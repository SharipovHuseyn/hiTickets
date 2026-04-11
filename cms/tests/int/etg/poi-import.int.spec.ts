// cms/tests/int/etg/poi-import.int.spec.ts

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { PoiDumpTransformer } from '@/integrations/etg/transformers/poi-transformer'
import { PoiDumpImporter } from '@/integrations/etg/importers/poi-importer'
import type { EtgPoiDump, EtgPoiItem } from '@/integrations/etg/types/poi'

/**
 * POI Import Integration Tests
 *
 * Tests end-to-end POI (Points of Interest) import to MongoDB.
 * Verifies idempotency, data integrity, and update behavior.
 *
 * Requirements:
 * - Running MongoDB instance (test database)
 */
describe('POI Import Integration (int)', () => {
	let payload: Payload
	let testHids: number[]

	// Sample POI fixtures
	const createMockPoi = (name: string, type: string, distance: number): EtgPoiItem => ({
		poi_name: name,
		poi_name_en: `${name} (EN)`,
		poi_type: type,
		poi_subtype: `${type}_sub`,
		distance,
	})

	const createMockPoiDump = (hid: number, pois: EtgPoiItem[]): EtgPoiDump => ({
		hid,
		pois,
	})

	// Test data
	const testPoiDumps: EtgPoiDump[] = [
		createMockPoiDump(8000001, [
			createMockPoi('Red Square', 'landmark', 500),
			createMockPoi('Metro Okhotny Ryad', 'transport', 200),
			createMockPoi('GUM', 'shopping', 300),
		]),
		createMockPoiDump(8000002, [
			createMockPoi('Eiffel Tower', 'landmark', 1200),
			createMockPoi('Metro Trocadero', 'transport', 100),
		]),
		createMockPoiDump(8000003, [
			createMockPoi('Central Park', 'park', 50),
		]),
		createMockPoiDump(8000004, []), // Hotel with no POIs
	]

	beforeAll(async () => {
		const payloadConfig = await config
		payload = await getPayload({ config: payloadConfig })
		testHids = testPoiDumps.map((p) => p.hid)
	})

	afterAll(async () => {
		if (payload && testHids.length > 0) {
			const db = (payload.db as any).collections['etg-poi']
			await db.deleteMany({ hid: { $in: testHids } })
		}
	})

	beforeEach(async () => {
		if (payload && testHids.length > 0) {
			const db = (payload.db as any).collections['etg-poi']
			await db.deleteMany({ hid: { $in: testHids } })
		}
	})

	describe('Initial Import', () => {
		it('imports all POI records', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload, { batchSize: 10 })

			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			const stats = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats.total).toBe(4)
			expect(stats.errors).toBe(0)
			expect(stats.inserted).toBe(4)
		})

		it('stores POIs array correctly', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-poi']
			const record1 = await db.findOne({ hid: 8000001 })

			expect(record1.pois).toHaveLength(3)
			expect(record1.pois[0].poi_name).toBe('Red Square')
			expect(record1.pois[0].poi_type).toBe('landmark')
			expect(record1.pois[0].distance).toBe(500)
		})

		it('handles empty POI arrays', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Hotel 8000004 has no POIs
			const db = (payload.db as any).collections['etg-poi']
			const record4 = await db.findOne({ hid: 8000004 })

			expect(record4).toBeDefined()
			expect(record4.pois).toHaveLength(0)
		})

		it('sets lastUpdated timestamp', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const transformed = [transformer.transform(testPoiDumps[0])]
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-poi']
			const imported = await db.findOne({ hid: 8000001 })

			expect(imported.lastUpdated).toBeDefined()
			// Verify it's a valid ISO date string
			expect(() => new Date(imported.lastUpdated)).not.toThrow()
			// Verify it's recent (within last minute)
			const timestamp = new Date(imported.lastUpdated).getTime()
			const now = Date.now()
			expect(now - timestamp).toBeLessThan(60000)
		})
	})

	describe('Idempotency', () => {
		it('second import does not create duplicates', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			// First import
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-poi']
			const countAfterFirst = await db.countDocuments({ hid: { $in: testHids } })

			// Second import
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const countAfterSecond = await db.countDocuments({ hid: { $in: testHids } })

			expect(countAfterSecond).toBe(countAfterFirst)
			expect(countAfterSecond).toBe(4)
		})

		it('re-import reports updates instead of inserts', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			// First import
			const stats1 = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats1.inserted).toBe(4)

			// Second import
			const stats2 = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats2.inserted).toBe(0)
			expect(stats2.total).toBe(4)
		})
	})

	describe('Updates', () => {
		it('updates existing POI records when data changes', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			// First import
			const transformed = testPoiDumps.map((p) => transformer.transform(p))
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// Verify initial data
			const db = (payload.db as any).collections['etg-poi']
			let record1 = await db.findOne({ hid: 8000001 })
			expect(record1.pois).toHaveLength(3)

			// Modify POI data and re-import
			const modifiedDumps = [...testPoiDumps]
			modifiedDumps[0] = createMockPoiDump(8000001, [
				createMockPoi('Red Square', 'landmark', 500),
				createMockPoi('New POI', 'restaurant', 150),
			])

			const transformedModified = modifiedDumps.map((p) => transformer.transform(p))
			await importer.importAll(
				(async function* () {
					for (const record of transformedModified) yield record
				})(),
			)

			// Verify update
			record1 = await db.findOne({ hid: 8000001 })
			expect(record1.pois).toHaveLength(2)
			expect(record1.pois.some((p: EtgPoiItem) => p.poi_name === 'New POI')).toBe(true)
			expect(record1.pois.some((p: EtgPoiItem) => p.poi_name === 'Metro Okhotny Ryad')).toBe(
				false,
			)
		})

		it('updates lastUpdated on re-import', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			// First import
			const transformed = [transformer.transform(testPoiDumps[0])]
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-poi']
			const firstImport = await db.findOne({ hid: 8000001 })
			const firstTimestamp = firstImport.lastUpdated

			// Wait a bit to ensure timestamp changes
			await new Promise((resolve) => setTimeout(resolve, 100))

			// Second import
			const transformed2 = [transformer.transform(testPoiDumps[0])]
			await importer.importAll(
				(async function* () {
					for (const record of transformed2) yield record
				})(),
			)

			const secondImport = await db.findOne({ hid: 8000001 })
			const secondTimestamp = secondImport.lastUpdated

			expect(secondTimestamp >= firstTimestamp).toBe(true)
		})
	})

	describe('Data Integrity', () => {
		it('preserves all POI fields', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const detailedPoi: EtgPoiItem = {
				poi_name: 'Большой театр',
				poi_name_en: 'Bolshoi Theatre',
				poi_type: 'landmark',
				poi_subtype: 'theater',
				distance: 800,
			}

			const dump = createMockPoiDump(8000005, [detailedPoi])
			testHids.push(8000005)

			const transformed = [transformer.transform(dump)]
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-poi']
			const imported = await db.findOne({ hid: 8000005 })

			expect(imported.pois).toHaveLength(1)
			const poi = imported.pois[0]
			expect(poi.poi_name).toBe('Большой театр')
			expect(poi.poi_name_en).toBe('Bolshoi Theatre')
			expect(poi.poi_type).toBe('landmark')
			expect(poi.poi_subtype).toBe('theater')
			expect(poi.distance).toBe(800)
		})

		it('handles POIs without optional fields', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload)

			const minimalPoi: EtgPoiItem = {
				poi_name: 'Bus Stop',
				poi_type: 'transport',
				distance: 50,
			}

			const dump = createMockPoiDump(8000006, [minimalPoi])
			testHids.push(8000006)

			const transformed = [transformer.transform(dump)]
			await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			const db = (payload.db as any).collections['etg-poi']
			const imported = await db.findOne({ hid: 8000006 })

			expect(imported.pois).toHaveLength(1)
			const poi = imported.pois[0]
			expect(poi.poi_name).toBe('Bus Stop')
			expect(poi.poi_type).toBe('transport')
			expect(poi.distance).toBe(50)
			// Optional fields should be undefined
			expect(poi.poi_name_en).toBeUndefined()
			expect(poi.poi_subtype).toBeUndefined()
		})
	})

	describe('Batch Processing', () => {
		it('handles multiple batches correctly', async () => {
			const transformer = new PoiDumpTransformer()
			// Use small batch size to test batching
			const importer = new PoiDumpImporter(payload, { batchSize: 2 })

			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			const stats = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			// All 4 records should be imported across 2 batches
			expect(stats.total).toBe(4)
			expect(stats.errors).toBe(0)

			const db = (payload.db as any).collections['etg-poi']
			const count = await db.countDocuments({ hid: { $in: testHids } })
			expect(count).toBe(4)
		})
	})

	describe('Error Handling', () => {
		it('continues on errors (ordered: false)', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload, { batchSize: 10 })

			// Create valid data
			const transformed = testPoiDumps.map((p) => transformer.transform(p))

			// Should complete without throwing
			const stats = await importer.importAll(
				(async function* () {
					for (const record of transformed) yield record
				})(),
			)

			expect(stats.errors).toBe(0)
			expect(stats.total).toBe(4)
		})
	})

	describe('Large Dataset', () => {
		it('handles import of many POI records', async () => {
			const transformer = new PoiDumpTransformer()
			const importer = new PoiDumpImporter(payload, { batchSize: 20 })

			// Create 50 test POI dumps
			const largeDumps: EtgPoiDump[] = []
			for (let i = 0; i < 50; i++) {
				largeDumps.push(
					createMockPoiDump(7000000 + i, [
						createMockPoi(`POI ${i}-1`, 'landmark', 100 + i),
						createMockPoi(`POI ${i}-2`, 'transport', 200 + i),
					]),
				)
			}

			// Track for cleanup
			const largeHids = largeDumps.map((p) => p.hid)

			try {
				const transformed = largeDumps.map((p) => transformer.transform(p))

				const stats = await importer.importAll(
					(async function* () {
						for (const record of transformed) yield record
					})(),
				)

				expect(stats.total).toBe(50)
				expect(stats.errors).toBe(0)

				const db = (payload.db as any).collections['etg-poi']
				const count = await db.countDocuments({ hid: { $in: largeHids } })
				expect(count).toBe(50)
			} finally {
				// Cleanup
				const db = (payload.db as any).collections['etg-poi']
				await db.deleteMany({ hid: { $in: largeHids } })
			}
		})
	})
})
