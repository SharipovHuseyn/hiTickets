import { page } from '@vitest/browser/context';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import HotelSearchResultCard from './HotelSearchResultCard.svelte';
import type { HotelSearchCard } from '$lib/types/hotels';
import type { Pathname } from '$app/types';

function amenity(code: string, label = code, iconUrl: string | null = null) {
	return { code, label, iconUrl };
}

function createCard(overrides: Partial<HotelSearchCard> = {}): HotelSearchCard {
	return {
		hid: 1,
			hotel: {
				hid: 1,
				name: 'Grand Moscow Hotel',
			starRating: 4,
			primaryPhoto: '/test-photo.jpg',
			images: ['/img1.jpg', '/img2.jpg'],
			address: 'ул. Тверская, 10',
			kind: 'hotel',
			latitude: 55.75,
			longitude: 37.61,
				amenities: [
					amenity('wifi', 'Wi-Fi'),
					amenity('parking', 'Парковка'),
					amenity('pool', 'Бассейн')
				],
				roomAmenities: [
					{ code: 'has-wifi', label: 'Wi-Fi', iconUrl: '/icons/wifi.svg' },
					{ code: 'air-conditioning', label: 'Кондиционер', iconUrl: '/icons/ac.svg' },
					{ code: 'has-tv', label: 'Телевизор', iconUrl: '/icons/tv.svg' }
				],
				metapolicies: [
					{ code: 'parking', label: 'Парковка', iconUrl: '/icons/parking.svg' },
					{ code: 'pets', label: 'Размещение с животными', iconUrl: '/icons/pets.svg' }
				]
			},
		rate: {
			price: 5000,
			currency: 'RUB',
			matchHash: 'abc',
			bookHash: 'def',
			isPackage: false,
			meal: null,
			freeCancellation: null,
			paymentType: null
		},
		reviews: { averageRating: 8.5, reviewCount: 120 },
		pois: [],
		...overrides
	};
}

const testHref = '/hotels/1' as Pathname;

describe('HotelSearchResultCard', () => {
	it('should render the hotel name', async () => {
		const card = createCard();
		render(HotelSearchResultCard, { card, href: testHref });

		// Hotel name appears in both mobile and desktop layouts
		const nameElements = page.getByText('Grand Moscow Hotel');
		await expect.element(nameElements.first()).toBeInTheDocument();
	});

	it('should render the address', async () => {
		const card = createCard();
		render(HotelSearchResultCard, { card, href: testHref });

		const address = page.getByText('ул. Тверская, 10');
		await expect.element(address.first()).toBeInTheDocument();
	});

	it('should render the price with formatting', async () => {
		const card = createCard({
			rate: {
				price: 12500,
				currency: 'RUB',
				matchHash: 'a',
				bookHash: 'b',
				isPackage: false,
				meal: null,
				freeCancellation: null,
				paymentType: null
			}
		});
		render(HotelSearchResultCard, { card, href: testHref });

		// Price should include formatted number and currency
		const priceText = page.getByText(/12\s?500/);
		await expect.element(priceText.first()).toBeInTheDocument();
	});

	it('should show "Цена по запросу" when isPackage is true', async () => {
		const card = createCard({
			rate: {
				price: null,
				currency: null,
				matchHash: 'a',
				bookHash: 'b',
				isPackage: true,
				meal: null,
				freeCancellation: null,
				paymentType: null
			}
		});
		render(HotelSearchResultCard, { card, href: testHref });

		const packageText = page.getByText('Цена по запросу');
		await expect.element(packageText.first()).toBeInTheDocument();
	});

	it('should show "Цена по запросу" when price is null', async () => {
		const card = createCard({
			rate: {
				price: null,
				currency: null,
				matchHash: 'a',
				bookHash: 'b',
				isPackage: false,
				meal: null,
				freeCancellation: null,
				paymentType: null
			}
		});
		render(HotelSearchResultCard, { card, href: testHref });

		const packageText = page.getByText('Цена по запросу');
		await expect.element(packageText.first()).toBeInTheDocument();
	});

	it('should render star icons matching starRating', async () => {
		const card = createCard({
				hotel: {
				hid: 1,
				name: 'Three Star',
				starRating: 3,
				primaryPhoto: null,
				images: [],
				address: null,
				kind: 'hotel',
				latitude: null,
				longitude: null,
					amenities: [],
					roomAmenities: [],
					metapolicies: []
				}
			});
		render(HotelSearchResultCard, { card, href: testHref });

		await expect.element(page.getByTestId('mobile-star-2')).toBeInTheDocument();
	});

	it('should render room/metapolicy labels from icon alts', async () => {
		const card = createCard();
		render(HotelSearchResultCard, { card, href: testHref });

		const wifi = page.getByAltText('Wi-Fi');
		await expect.element(wifi.first()).toBeInTheDocument();

		const parking = page.getByAltText('Парковка');
		await expect.element(parking.first()).toBeInTheDocument();
	});

	it('should render visible desktop amenity and policy labels', async () => {
		const card = createCard();
		render(HotelSearchResultCard, { card, href: testHref });

		await expect.element(page.getByText('Кондиционер').first()).toBeInTheDocument();
		await expect.element(page.getByText('Размещение с животными').first()).toBeInTheDocument();
	});

	it('should show extra amenities count when more than 3', async () => {
		const card = createCard({
				hotel: {
				hid: 1,
				name: 'Many Amenities',
				starRating: 4,
				primaryPhoto: null,
				images: [],
				address: null,
				kind: 'hotel',
				latitude: null,
				longitude: null,
				amenities: [
					amenity('wifi', 'Wi-Fi'),
					amenity('parking', 'Парковка'),
					amenity('pool', 'Бассейн'),
					amenity('restaurant', 'Ресторан'),
					amenity('fitness', 'Фитнес')
				],
					roomAmenities: [
					{ code: 'wifi', label: 'Wi-Fi', iconUrl: '/icons/wifi.svg' },
					{ code: 'parking', label: 'Парковка', iconUrl: '/icons/parking.svg' },
					{ code: 'pool', label: 'Бассейн', iconUrl: '/icons/pool.svg' },
					{ code: 'restaurant', label: 'Ресторан', iconUrl: '/icons/restaurant.svg' },
					{ code: 'fitness', label: 'Фитнес', iconUrl: '/icons/fitness.svg' },
					{ code: 'spa', label: 'СПА', iconUrl: '/icons/spa.svg' }
					],
					metapolicies: [
						{ code: 'parking', label: 'Парковка', iconUrl: '/icons/parking.svg' },
						{ code: 'pets', label: 'Питомцы', iconUrl: '/icons/pets.svg' },
						{ code: 'shuttle', label: 'Трансфер', iconUrl: '/icons/shuttle.svg' },
						{ code: 'deposit', label: 'Депозит', iconUrl: '/icons/deposit.svg' },
						{ code: 'visa', label: 'Визовая поддержка', iconUrl: '/icons/visa.svg' }
					]
				}
			});
		render(HotelSearchResultCard, { card, href: testHref });

		// Should show +2 for the extra amenities
		const extra = page.getByText('+2');
		await expect.element(extra.first()).toBeInTheDocument();
	});

	it('should render carousel buttons when multiple images', async () => {
		const card = createCard({
				hotel: {
				hid: 1,
				name: 'Multi Image Hotel',
				starRating: 3,
				primaryPhoto: null,
				images: ['/a.jpg', '/b.jpg', '/c.jpg'],
				address: null,
				kind: 'hotel',
				latitude: null,
				longitude: null,
					amenities: [],
					roomAmenities: [],
					metapolicies: []
				}
			});
		render(HotelSearchResultCard, { card, href: testHref });

		const prevButtons = page.getByRole('button', { name: 'Предыдущее фото' });
		await expect.element(prevButtons.first()).toBeInTheDocument();

		const nextButtons = page.getByRole('button', { name: 'Следующее фото' });
		await expect.element(nextButtons.first()).toBeInTheDocument();
	});

	it('should NOT render carousel buttons when single image', async () => {
		const card = createCard({
				hotel: {
				hid: 1,
				name: 'Single Image',
				starRating: 3,
				primaryPhoto: '/only.jpg',
				images: ['/only.jpg'],
				address: null,
				kind: 'hotel',
				latitude: null,
				longitude: null,
					amenities: [],
					roomAmenities: [],
					metapolicies: []
				}
			});
		render(HotelSearchResultCard, { card, href: testHref });

		const prevButtons = page.getByRole('button', { name: 'Предыдущее фото' });
		await expect.element(prevButtons).not.toBeInTheDocument();
	});

	it('should render the rating badge when rating is not null', async () => {
		const card = createCard({ reviews: { averageRating: 9.2, reviewCount: 50 } });
		render(HotelSearchResultCard, { card, href: testHref });

		// Rating value should be visible
		const ratingText = page.getByText('9.2');
		await expect.element(ratingText.first()).toBeInTheDocument();

		// Rating label "Превосходно" for 9.2
		const label = page.getByText('Превосходно');
		await expect.element(label.first()).toBeInTheDocument();
	});

	it('should render "Показать все номера" button text', async () => {
		const card = createCard();
		render(HotelSearchResultCard, { card, href: testHref });

		const btn = page.getByText('Показать все номера');
		await expect.element(btn.first()).toBeInTheDocument();
	});

	it('should fallback to "Отель" when hotel name is missing', async () => {
		const card = createCard({ hotel: undefined as any });
		render(HotelSearchResultCard, { card, href: testHref });

		const fallback = page.getByText('Отель');
		await expect.element(fallback.first()).toBeInTheDocument();
	});
});
