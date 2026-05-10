import { describe, expect, it, vi, beforeEach } from 'vitest'

import { syncHotelMetapolicyIcons } from '@/integrations/etg/services/hotel-metapolicy-icons-sync'
import { resolveSelectedLocales } from '@/integrations/etg/scripts/sync-hotel-metapolicies'

function createMockPayload() {
	const find = vi.fn(async ({ where }: { where: { code: { equals: string } } }) => {
		const code = where.code.equals
		return {
			totalDocs: code === 'check_in_check_out' || code === 'meal' ? 1 : 0,
			docs: code === 'check_in_check_out' || code === 'meal' ? [{ id: `${code}-id` }] : [],
		}
	})

	return {
		find,
		create: vi.fn(async () => ({ id: 'created-id' })),
		update: vi.fn(async () => ({})),
		logger: {
			info: vi.fn(),
			warn: vi.fn(),
			error: vi.fn(),
		},
		config: {
			localization: {
				locales: [{ code: 'ru' }, { code: 'en' }],
			},
		},
	}
}

describe('syncHotelMetapolicyIcons', () => {
	beforeEach(() => {
		vi.clearAllMocks()
	})

	it('dry-runs without writing and reports candidate counts', async () => {
		const payload = createMockPayload()

		await syncHotelMetapolicyIcons(payload as any, { execute: false, locales: ['ru'] })

		expect(payload.create).not.toHaveBeenCalled()
		expect(payload.update).not.toHaveBeenCalled()
		expect(payload.find).toHaveBeenCalledTimes(14)
		expect(payload.logger.info).toHaveBeenCalledWith(
			expect.stringContaining('create candidates: 12, update candidates: 2'),
		)
	})

	it('creates missing codes and updates localized labels when executing', async () => {
		const payload = createMockPayload()

		await syncHotelMetapolicyIcons(payload as any, { execute: true, locales: ['ru', 'en'] })

		expect(payload.create).toHaveBeenCalledTimes(12)
		expect(payload.update).toHaveBeenCalledTimes(16)
		expect(payload.create).toHaveBeenCalledWith(
			expect.objectContaining({
				collection: 'hotel-metapolicy-icons',
				data: expect.objectContaining({ code: 'internet', label: 'Интернет' }),
				locale: 'ru',
			}),
		)
		expect(payload.update).toHaveBeenCalledWith(
			expect.objectContaining({
				collection: 'hotel-metapolicy-icons',
				id: 'check_in_check_out-id',
				data: expect.objectContaining({ label: 'Заезд / выезд' }),
				locale: 'ru',
			}),
		)
	})
})

describe('resolveSelectedLocales', () => {
	it('returns all payload locales when --all-locales is set', () => {
		const locales = resolveSelectedLocales({ execute: false, allLocales: true, help: false }, ['ru', 'en'])

		expect(locales).toEqual(['ru', 'en'])
	})

	it('defaults to ru when no locales are provided', () => {
		const locales = resolveSelectedLocales({ execute: false, allLocales: false, help: false }, ['ru', 'en'])

		expect(locales).toEqual(['ru'])
	})
})
