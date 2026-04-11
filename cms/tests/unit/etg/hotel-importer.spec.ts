// cms/tests/unit/etg/hotel-importer.spec.ts

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
	HotelDumpImporter,
	type ImportStats,
	type ImportOptions,
} from '@/integrations/etg/importers/hotel-importer'
import type { PayloadHotel } from '@/integrations/etg/transformers/hotel-transformer'

// ---------------------------------------------------------------------------
// Test Fixtures
// ---------------------------------------------------------------------------

/**
 * Factory function to create a PayloadHotel with defaults
 */
function createPayloadHotel(overrides: Partial<PayloadHotel> = {}): PayloadHotel {
	return {
		hid: Math.floor(Math.random() * 100000),
		name: { en: 'Test Hotel' },
		address: { en: '123 Test St' },
		latitude: 55.75,
		longitude: 37.62,
		kind: 'Hotel',
		starRating: 4,
		checkInTime: '14:00',
		checkOutTime: '12:00',
		amenityGroups: null,
		imagesExt: null,
		metapolicyStruct: null,
		etgRegionId: 100,
		roomGroups: [],
		isClosed: false,
		lastUpdated: new Date().toISOString(),
		...overrides,
	}
}

/**
 * Create a mock Payload instance
 */
function createMockPayload(bulkWriteResult: { upsertedCount: number; modifiedCount: number } | Error) {
	const bulkWrite = bulkWriteResult instanceof Error
		? vi.fn().mockRejectedValue(bulkWriteResult)
		: vi.fn().mockResolvedValue(bulkWriteResult)

	return {
		db: {
			collections: {
				'etg-hotels': {
					bulkWrite,
				},
			},
		},
		logger: {
			info: vi.fn(),
			error: vi.fn(),
			warn: vi.fn(),
		},
	}
}

/**
 * Create an async generator from array
 */
async function* arrayToAsyncGenerator<T>(arr: T[]): AsyncIterable<T> {
	for (const item of arr) {
		yield item
	}
}

// ---------------------------------------------------------------------------
// HotelDumpImporter.importBatch
// ---------------------------------------------------------------------------

describe('HotelDumpImporter', () => {
	describe('importBatch', () => {
		it('calls bulkWrite with upsert operations', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 2, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
			]
			await importer.importBatch(hotels)

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			expect(bulkWrite).toHaveBeenCalledTimes(1)

			const [operations] = bulkWrite.mock.calls[0]
			expect(operations).toHaveLength(2)
			expect(operations[0].updateOne.filter).toEqual({ hid: 1 })
			expect(operations[0].updateOne.upsert).toBe(true)
			expect(operations[1].updateOne.filter).toEqual({ hid: 2 })
		})

		it('uses ordered:false for performance', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			await importer.importBatch([createPayloadHotel()])

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			const [, options] = bulkWrite.mock.calls[0]
			expect(options).toEqual({ ordered: false })
		})

		it('returns inserted and updated counts', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 5, modifiedCount: 3 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const result = await importer.importBatch([createPayloadHotel()])

			expect(result.inserted).toBe(5)
			expect(result.updated).toBe(3)
		})

		it('returns zero counts for empty batch', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 0, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const result = await importer.importBatch([])

			expect(result.inserted).toBe(0)
			expect(result.updated).toBe(0)
			// bulkWrite should NOT be called for empty batch
			expect(mockPayload.db.collections['etg-hotels'].bulkWrite).not.toHaveBeenCalled()
		})

		it('uses $set for update operation', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			await importer.importBatch([createPayloadHotel({ hid: 123, starRating: 5 })])

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			const [operations] = bulkWrite.mock.calls[0]
			expect(operations[0].updateOne.update).toHaveProperty('$set')
			expect(operations[0].updateOne.update.$set).toHaveProperty('starRating', 5)
		})

		it('converts localized fields to dot notation', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const hotel = createPayloadHotel({
				hid: 100,
				name: { ru: 'Тестовый Отель' },
				address: { ru: 'Москва' },
			})
			await importer.importBatch([hotel])

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			const [operations] = bulkWrite.mock.calls[0]
			const setDoc = operations[0].updateOne.update.$set

			// Should use dot notation for localized fields
			expect(setDoc).toHaveProperty('name.ru', 'Тестовый Отель')
			expect(setDoc).toHaveProperty('address.ru', 'Москва')
			// Should NOT have flat 'name' or 'address' keys
			expect(setDoc).not.toHaveProperty('name')
			expect(setDoc).not.toHaveProperty('address')
		})

		it('handles undefined upsertedCount/modifiedCount gracefully', async () => {
			const mockPayload = {
				db: {
					collections: {
						'etg-hotels': {
							bulkWrite: vi.fn().mockResolvedValue({}), // Empty result
						},
					},
				},
				logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
			}
			const importer = new HotelDumpImporter(mockPayload as any)

			const result = await importer.importBatch([createPayloadHotel()])

			expect(result.inserted).toBe(0)
			expect(result.updated).toBe(0)
		})
	})

	describe('importAll', () => {
		it('batches hotels into groups of batchSize', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 2, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any, { batchSize: 2 })

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
				createPayloadHotel({ hid: 3 }),
				createPayloadHotel({ hid: 4 }),
				createPayloadHotel({ hid: 5 }),
			]
			await importer.importAll(arrayToAsyncGenerator(hotels))

			// 5 hotels with batchSize 2 = 3 batches (2, 2, 1)
			expect(mockPayload.db.collections['etg-hotels'].bulkWrite).toHaveBeenCalledTimes(3)
		})

		it('calls onProgress callback after each batch', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const onProgress = vi.fn()
			const importer = new HotelDumpImporter(mockPayload as any, { 
				batchSize: 1, 
				onProgress 
			})

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
			]
			await importer.importAll(arrayToAsyncGenerator(hotels))

			// onProgress should be called after each batch
			expect(onProgress).toHaveBeenCalledTimes(2)
		})

		it('onProgress receives cumulative stats', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 1 })
			const progressCalls: ImportStats[] = []
			const onProgress = (stats: ImportStats) => progressCalls.push({ ...stats })
			const importer = new HotelDumpImporter(mockPayload as any, { 
				batchSize: 1, 
				onProgress 
			})

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
			]
			await importer.importAll(arrayToAsyncGenerator(hotels))

			// First call: 1 inserted, 1 updated, total 1
			expect(progressCalls[0].total).toBe(1)
			expect(progressCalls[0].inserted).toBe(1)
			expect(progressCalls[0].updated).toBe(1)

			// Second call: cumulative - 2 inserted, 2 updated, total 2
			expect(progressCalls[1].total).toBe(2)
			expect(progressCalls[1].inserted).toBe(2)
			expect(progressCalls[1].updated).toBe(2)
		})

		it('handles batch errors gracefully - continues processing', async () => {
			const bulkWrite = vi.fn()
				.mockRejectedValueOnce(new Error('Batch 1 failed'))
				.mockResolvedValueOnce({ upsertedCount: 1, modifiedCount: 0 })

			const mockPayload = {
				db: { collections: { 'etg-hotels': { bulkWrite } } },
				logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
			}
			const importer = new HotelDumpImporter(mockPayload as any, { batchSize: 1 })

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
			]
			const stats = await importer.importAll(arrayToAsyncGenerator(hotels))

			// First batch errored, second succeeded
			expect(stats.errors).toBe(1)
			expect(stats.inserted).toBe(1)
			expect(stats.total).toBe(2)
		})

		it('returns final stats with timing', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 2, modifiedCount: 1 })
			const importer = new HotelDumpImporter(mockPayload as any, { batchSize: 100 })

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
				createPayloadHotel({ hid: 3 }),
			]
			const stats = await importer.importAll(arrayToAsyncGenerator(hotels))

			expect(stats.total).toBe(3)
			expect(stats.inserted).toBe(2)
			expect(stats.updated).toBe(1)
			expect(stats.errors).toBe(0)
			expect(stats.startTime).toBeLessThanOrEqual(Date.now())
		})

		it('processes remaining hotels in final partial batch', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any, { batchSize: 3 })

			const hotels = [
				createPayloadHotel({ hid: 1 }),
				createPayloadHotel({ hid: 2 }),
				createPayloadHotel({ hid: 3 }),
				createPayloadHotel({ hid: 4 }), // Remaining after first batch
			]
			const stats = await importer.importAll(arrayToAsyncGenerator(hotels))

			expect(stats.total).toBe(4)
			// 2 batches: first with 3, second with 1
			expect(mockPayload.db.collections['etg-hotels'].bulkWrite).toHaveBeenCalledTimes(2)
		})

		it('handles empty input gracefully', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 0, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const stats = await importer.importAll(arrayToAsyncGenerator([]))

			expect(stats.total).toBe(0)
			expect(stats.inserted).toBe(0)
			expect(stats.updated).toBe(0)
			expect(stats.errors).toBe(0)
		})

		it('logs import progress info', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any, { batchSize: 100 })

			await importer.importAll(arrayToAsyncGenerator([createPayloadHotel()]))

			// Should log start message
			expect(mockPayload.logger.info).toHaveBeenCalled()
		})

		it('logs final summary with timing', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			await importer.importAll(arrayToAsyncGenerator([createPayloadHotel()]))

			// Should log completion message
			const infoCalls = mockPayload.logger.info.mock.calls.map((c: any) => c[0])
			const hasCompleteLog = infoCalls.some((msg: string) => msg.includes('Import complete'))
			const hasTimeLog = infoCalls.some((msg: string) => msg.includes('Time'))

			expect(hasCompleteLog).toBe(true)
			expect(hasTimeLog).toBe(true)
		})
	})

	describe('constructor options', () => {
		it('uses default batchSize of 500', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 0, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			// Create 501 hotels - should result in 2 batches
			const hotels = Array.from({ length: 501 }, (_, i) => createPayloadHotel({ hid: i }))
			await importer.importAll(arrayToAsyncGenerator(hotels))

			expect(mockPayload.db.collections['etg-hotels'].bulkWrite).toHaveBeenCalledTimes(2)
		})

		it('respects custom batchSize', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 0, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any, { batchSize: 10 })

			const hotels = Array.from({ length: 25 }, (_, i) => createPayloadHotel({ hid: i }))
			await importer.importAll(arrayToAsyncGenerator(hotels))

			// 25 hotels with batchSize 10 = 3 batches (10, 10, 5)
			expect(mockPayload.db.collections['etg-hotels'].bulkWrite).toHaveBeenCalledTimes(3)
		})

		it('respects progressInterval for logging', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 0, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any, { 
				batchSize: 5,
				progressInterval: 10,
			})

			// Create 25 hotels - should log progress at 10, 20
			const hotels = Array.from({ length: 25 }, (_, i) => createPayloadHotel({ hid: i }))
			await importer.importAll(arrayToAsyncGenerator(hotels))

			// Check that progress was logged (at least start + 2 progress + final)
			expect(mockPayload.logger.info.mock.calls.length).toBeGreaterThanOrEqual(4)
		})
	})

	describe('buildSetDocument (via importBatch)', () => {
		it('preserves non-localized fields directly', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const hotel = createPayloadHotel({
				hid: 999,
				starRating: 5,
				latitude: 40.7128,
				longitude: -74.0060,
				isClosed: true,
			})
			await importer.importBatch([hotel])

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			const setDoc = bulkWrite.mock.calls[0][0][0].updateOne.update.$set

			expect(setDoc.hid).toBe(999)
			expect(setDoc.starRating).toBe(5)
			expect(setDoc.latitude).toBe(40.7128)
			expect(setDoc.longitude).toBe(-74.0060)
			expect(setDoc.isClosed).toBe(true)
		})

		it('handles roomGroups array (not flattened)', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const hotel = createPayloadHotel({
				hid: 888,
				roomGroups: [
					{
						blockType: 'etg-room-group',
						roomGroupId: 1,
						name: { en: 'Standard' },
						imagesExt: null,
						amenities: null,
						rgExt: null,
					},
				],
			})
			await importer.importBatch([hotel])

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			const setDoc = bulkWrite.mock.calls[0][0][0].updateOne.update.$set

			// roomGroups should be preserved as array, not flattened
			expect(setDoc.roomGroups).toBeInstanceOf(Array)
			expect(setDoc.roomGroups).toHaveLength(1)
		})

		it('handles multiple locales in same field (both ru and en)', async () => {
			const mockPayload = createMockPayload({ upsertedCount: 1, modifiedCount: 0 })
			const importer = new HotelDumpImporter(mockPayload as any)

			const hotel = createPayloadHotel({
				hid: 777,
				name: { ru: 'Отель', en: 'Hotel' },
				address: { ru: 'Москва', en: 'Moscow' },
			})
			await importer.importBatch([hotel])

			const bulkWrite = mockPayload.db.collections['etg-hotels'].bulkWrite
			const setDoc = bulkWrite.mock.calls[0][0][0].updateOne.update.$set

			expect(setDoc['name.ru']).toBe('Отель')
			expect(setDoc['name.en']).toBe('Hotel')
			expect(setDoc['address.ru']).toBe('Москва')
			expect(setDoc['address.en']).toBe('Moscow')
		})
	})
})
