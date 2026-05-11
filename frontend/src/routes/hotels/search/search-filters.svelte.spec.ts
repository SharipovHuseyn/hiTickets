import { describe, expect, it } from 'vitest';
import { flushSync } from 'svelte';

import { createHotelSearchFilters } from './search-filters.svelte';
import type { HotelSearchCard, ResolvedAmenity } from '$lib/types/hotels';

function amenity(code: string, label = code): ResolvedAmenity {
	return { code, label, iconUrl: null };
}

function createCard(overrides: Partial<HotelSearchCard> = {}): HotelSearchCard {
	return {
		hid: 1,
		hotel: {
			hid: 1,
			name: 'Test Hotel',
			starRating: 4,
			primaryPhoto: 'photo.jpg',
			images: ['photo.jpg'],
			address: 'Street 1',
			kind: 'hotel',
			latitude: 55.75,
			longitude: 37.61,
			amenities: [amenity('wifi', 'Wi-Fi')],
			roomAmenities: [],
			metapolicies: []
		},
		rate: {
			price: 5000,
			currency: 'RUB',
			matchHash: 'match',
			bookHash: 'book',
			isPackage: false,
			meal: 'ro',
			freeCancellation: false,
			paymentType: 'now'
		},
		reviews: { averageRating: 8.5, reviewCount: 42 },
		pois: [],
		...overrides
	};
}

describe('createHotelSearchFilters', () => {
	it('builds faceted options from actual results and keeps selected zero-count option visible', () => {
		const results: HotelSearchCard[] = [
			createCard({
				hid: 1,
				hotel: {
					...createCard().hotel!,
					kind: 'hotel',
					starRating: 4,
					amenities: [amenity('wifi', 'Wi-Fi'), amenity('pool', 'Бассейн')]
				},
				rate: {
					...createCard().rate,
					meal: 'breakfast',
					freeCancellation: true,
					paymentType: 'at_property'
				}
			}),
			createCard({
				hid: 2,
				hotel: {
					...createCard().hotel!,
					kind: 'apartments',
					starRating: 0,
					amenities: [amenity('kitchen', 'Кухня')]
				},
				rate: {
					...createCard().rate,
					meal: 'ro',
					freeCancellation: false,
					paymentType: 'now'
				}
			})
		];

		const filters = createHotelSearchFilters({
			getResults: () => results,
			createHotelHref: (hid) => `/hotels/${hid}`
		});

		expect(filters.propertyTypeOptions).toEqual([
			{ value: 'hotel', label: 'Отели, меблированные комнаты', count: 1 },
			{ value: 'apartment', label: 'Апартаменты, квартиры', count: 1 }
		]);

		expect(filters.amenityOptions).toEqual([
			{ value: 'pool', label: 'Бассейн', count: 1 },
			{ value: 'kitchen', label: 'Кухня', count: 1 },
			{ value: 'wifi', label: 'Wi-Fi', count: 1 }
		]);

		expect(filters.policyOptions).toEqual([
			{ value: 'breakfast_included', label: 'Завтрак включён', count: 1 },
			{ value: 'free_cancellation', label: 'Бесплатная отмена', count: 1 },
			{ value: 'pay_at_property', label: 'Оплата на месте', count: 1 }
		]);

		expect(filters.starOptions).toEqual([
			{ value: 4, label: '4 ★', count: 1 },
			{ value: 0, label: 'или без звёзд', count: 1 }
		]);

		flushSync(() => {
			filters.toggleAmenity('pool');
		});

		expect(filters.displayResults.map((card) => card.hid)).toEqual([1]);
		expect(filters.propertyTypeOptions).toEqual([
			{ value: 'hotel', label: 'Отели, меблированные комнаты', count: 1 }
		]);

		flushSync(() => {
			filters.togglePropertyType('apartment');
		});

		expect(filters.displayResults).toEqual([]);
		expect(filters.propertyTypeOptions).toEqual([
			{ value: 'hotel', label: 'Отели, меблированные комнаты', count: 1 },
			{ value: 'apartment', label: 'Апартаменты, квартиры', count: 0 }
		]);
	});
});
