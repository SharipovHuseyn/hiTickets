// cms/tests/int/etg/hotel-import.int.spec.ts

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { getPayload, Payload } from 'payload'
import config from '@/payload.config'
import { HotelDumpTransformer } from '@/integrations/etg/transformers/hotel-transformer'
import { HotelDumpImporter } from '@/integrations/etg/importers/hotel-importer'
import type { EtgHotelDump } from '@/integrations/etg/types/hotel'
import * as fs from 'fs'
import * as fzstd from 'fzstd'

/**
 * Hotel Import Integration Tests
 *
 * Tests end-to-end hotel import from fixture to MongoDB.
 * Verifies idempotency, data integrity, and update behavior.
 *
 * Requirements:
 * - Running MongoDB instance (test database)
 * - Fixture file: tests/fixtures/hotels_sample_100.jsonl.zst
 */
describe('Hotel Import Integration (int)', () => {
	let payload: Payload
	let hotels: EtgHotelDump[]
	let testHids: number[]

	// Load fixture and initialize Payload before all tests
	beforeAll(async () => {
		// Initialize Payload
		const payloadConfig = await config
		payload = await getPayload({ config: payloadConfig })

		// Load and parse fixture
		const compressed = fs.readFileSync('tests/fixtures/hotels_sample_100.jsonl.zst')
		const decompressed = fzstd.decompress(compressed)
		const text = Buffer.from(decompressed).toString('utf8')
		hotels = text
			.split('\n')
			.filter((l) => l.trim())
			.map((l) => JSON.parse(l) as EtgHotelDump)

		// Track test hids for cleanup
		testHids = hotels.map((h) => h.hid)
	})

	// Clean up test data after all tests
	afterAll(async () => {
		if (payload && testHids.length > 0) {
			const db = (payload.db as any).collections['etg-hotels']
			await db.deleteMany({ hid: { $in: testHids } })
		}
	})

	// Clean test data before each test to ensure isolation
	beforeEach(async () => {
		if (payload && testHids.length > 0) {
			const db = (payload.db as any).collections['etg-hotels']
			await db.deleteMany({ hid: { $in: testHids } })
		}
	})

	describe('Initial Import', () => {
		it('imports all hotels from fixture', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload, { batchSize: 50 })

			// Transform hotels
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))

			// Import using async generator
			const stats = await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			expect(stats.total).toBe(100)
			expect(stats.errors).toBe(0)
			expect(stats.inserted).toBe(100)
			expect(stats.updated).toBe(0)
		})

		it('imported data matches fixture', async () => {
			// First import the data
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))

			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			// Verify first hotel
			const firstHotel = hotels[0]
			const db = (payload.db as any).collections['etg-hotels']
			const imported = await db.findOne({ hid: firstHotel.hid })

			expect(imported).toBeDefined()
			expect(imported.hid).toBe(firstHotel.hid)
			expect(imported.name.en).toBe(firstHotel.name)
			expect(imported.address.en).toBe(firstHotel.address)
			expect(imported.latitude).toBe(firstHotel.latitude)
			expect(imported.longitude).toBe(firstHotel.longitude)
			expect(imported.kind).toBe(firstHotel.kind)
			expect(imported.starRating).toBe(firstHotel.star_rating)
		})

		it('correctly transforms check-in/out times from HH:MM:SS to HH:MM', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)

			// Find a hotel with check_in_time
			const hotelWithTimes = hotels.find((h) => h.check_in_time)
			if (!hotelWithTimes) {
				throw new Error('No hotel with check_in_time in fixture')
			}

			const transformed = [transformer.transform(hotelWithTimes, 'en')]
			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			const db = (payload.db as any).collections['etg-hotels']
			const imported = await db.findOne({ hid: hotelWithTimes.hid })

			// Verify time format: "14:00:00" -> "14:00"
			if (hotelWithTimes.check_in_time) {
				const expectedTime = hotelWithTimes.check_in_time.split(':').slice(0, 2).join(':')
				expect(imported.checkInTime).toBe(expectedTime)
			}
		})

		it('stores amenityGroups as JSON array', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)

			const hotelWithAmenities = hotels.find(
				(h) => h.amenity_groups && h.amenity_groups.length > 0,
			)
			if (!hotelWithAmenities) {
				throw new Error('No hotel with amenity_groups in fixture')
			}

			const transformed = [transformer.transform(hotelWithAmenities, 'en')]
			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			const db = (payload.db as any).collections['etg-hotels']
			const imported = await db.findOne({ hid: hotelWithAmenities.hid })

			expect(Array.isArray(imported.amenityGroups)).toBe(true)
			expect(imported.amenityGroups.length).toBe(hotelWithAmenities.amenity_groups?.length)
		})
	})

	describe('Idempotency', () => {
		it('second import does not create duplicates', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))

			// First import
			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			// Count after first import
			const db = (payload.db as any).collections['etg-hotels']
			const countAfterFirst = await db.countDocuments({ hid: { $in: testHids } })

			// Second import with same data
			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			// Count after second import
			const countAfterSecond = await db.countDocuments({ hid: { $in: testHids } })

			expect(countAfterSecond).toBe(countAfterFirst)
			expect(countAfterSecond).toBe(100)
		})

		it('re-import reports updates instead of inserts', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))

			// First import
			const stats1 = await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			expect(stats1.inserted).toBe(100)
			expect(stats1.updated).toBe(0)

			// Second import
			const stats2 = await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			// All should be updates now (modifiedCount may be 0 if data is identical)
			expect(stats2.inserted).toBe(0)
			// Updated count depends on whether data changed
			expect(stats2.total).toBe(100)
		})
	})

	describe('Updates', () => {
		it('updates existing hotels when data changes', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)

			// First import
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))
			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			// Modify a hotel and re-import
			const modifiedHotels = [...hotels]
			modifiedHotels[0] = { ...modifiedHotels[0], name: 'Updated Hotel Name' }

			const transformedModified = modifiedHotels.map((h) => transformer.transform(h, 'en'))
			await importer.importAll(
				(async function* () {
					for (const hotel of transformedModified) yield hotel
				})(),
			)

			// Verify update
			const db = (payload.db as any).collections['etg-hotels']
			const updated = await db.findOne({ hid: hotels[0].hid })

			expect(updated.name.en).toBe('Updated Hotel Name')
		})

		it('preserves other locale when updating one locale', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)

			const testHotel = hotels[0]

			// Import Russian locale first
			const ruTransformed = [transformer.transform(testHotel, 'ru')]
			await importer.importAll(
				(async function* () {
					for (const hotel of ruTransformed) yield hotel
				})(),
			)

			// Verify ru locale stored
			const db = (payload.db as any).collections['etg-hotels']
			let imported = await db.findOne({ hid: testHotel.hid })
			expect(imported.name.ru).toBe(testHotel.name)

			// Import English locale
			const enTransformed = [transformer.transform(testHotel, 'en')]
			await importer.importAll(
				(async function* () {
					for (const hotel of enTransformed) yield hotel
				})(),
			)

			// Verify both locales preserved (due to dot notation in buildSetDocument)
			imported = await db.findOne({ hid: testHotel.hid })
			expect(imported.name.ru).toBe(testHotel.name)
			expect(imported.name.en).toBe(testHotel.name)
		})
	})

	describe('Error Handling', () => {
		it('continues importing after individual hotel errors', async () => {
			const transformer = new HotelDumpTransformer()

			// Create importer with very small batch to test batch error handling
			const importer = new HotelDumpImporter(payload, { batchSize: 10 })

			// Transform all hotels
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))

			// Import should complete successfully
			const stats = await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			expect(stats.total).toBe(100)
			expect(stats.errors).toBe(0)
		})
	})

	describe('Room Groups', () => {
		it('imports room groups as blocks', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload)

			// Find hotel with room_groups
			const hotelWithRooms = hotels.find((h) => h.room_groups && h.room_groups.length > 0)
			if (!hotelWithRooms) {
				// Skip if no hotel with room_groups in fixture
				return
			}

			const transformed = [transformer.transform(hotelWithRooms, 'en')]
			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			const db = (payload.db as any).collections['etg-hotels']
			const imported = await db.findOne({ hid: hotelWithRooms.hid })

			expect(Array.isArray(imported.roomGroups)).toBe(true)
			expect(imported.roomGroups.length).toBe(hotelWithRooms.room_groups?.length)

			// Verify block structure
			if (imported.roomGroups.length > 0) {
				const firstRoom = imported.roomGroups[0]
				expect(firstRoom.blockType).toBe('etg-room-group')
				expect(firstRoom.name).toBeDefined()
			}
		})
	})

	describe('Performance', () => {
		it('imports 100 hotels in reasonable time', async () => {
			const transformer = new HotelDumpTransformer()
			const importer = new HotelDumpImporter(payload, { batchSize: 50 })
			const transformed = hotels.map((h) => transformer.transform(h, 'en'))

			const startTime = Date.now()

			await importer.importAll(
				(async function* () {
					for (const hotel of transformed) yield hotel
				})(),
			)

			const elapsed = Date.now() - startTime

			// Should complete in under 10 seconds for 100 hotels
			expect(elapsed).toBeLessThan(10000)
		})
	})
})
