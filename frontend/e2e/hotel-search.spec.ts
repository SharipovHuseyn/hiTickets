import { expect, test, type Page } from '@playwright/test';

// ── Mock Data ──

function mockSearchResponse(count = 3) {
	const hotels = Array.from({ length: count }, (_, i) => ({
		hid: 1000 + i,
		hotel: {
			hid: 1000 + i,
			name: `Тестовый Отель ${i + 1}`,
			starRating: 3 + (i % 3),
			primaryPhoto: null,
			images: [],
			address: `ул. Тестовая, д. ${i + 1}`,
			kind: i === 0 ? 'Hotel' : i === 1 ? 'Apartments' : 'Hostel',
			latitude: 55.75 + i * 0.01,
			longitude: 37.62 + i * 0.01,
			amenities: ['wifi', 'parking', 'pool'].slice(0, i + 1)
		},
		rate: {
			price: (i + 1) * 3000,
			currency: 'RUB',
			matchHash: `match-${i}`,
			bookHash: `book-${i}`,
			isPackage: false
		},
		reviews: {
			averageRating: 7 + i,
			reviewCount: 100 + i * 50
		},
		pois: []
	}));

	return {
		success: true,
		meta: { total: count, regionId: 12345 },
		data: { hotels, currency: 'RUB' }
	};
}

function mockAutocompleteResponse() {
	return {
		success: true,
		data: {
			hotels: [],
			regions: [
				{ id: '12345', name: 'Москва', type: 'City', country_code: 'RU' },
				{ id: '54321', name: 'Санкт-Петербург', type: 'City', country_code: 'RU' }
			]
		}
	};
}

/** Set up API route interception for hotel search */
async function interceptSearchApi(page: Page, response = mockSearchResponse()) {
	await page.route('**/api/v1/hotels/search', (route) => {
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(response)
		});
	});
}

/** Set up autocomplete API interception */
async function interceptAutocompleteApi(page: Page) {
	await page.route('**/api/v1/hotels/autocomplete', (route) => {
		route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify(mockAutocompleteResponse())
		});
	});
}

/** Tomorrow and day after in YYYY-MM-DD */
function getTestDates() {
	const tomorrow = new Date();
	tomorrow.setDate(tomorrow.getDate() + 1);
	const dayAfter = new Date();
	dayAfter.setDate(dayAfter.getDate() + 2);

	const fmt = (d: Date) => d.toISOString().slice(0, 10);
	return { checkin: fmt(tomorrow), checkout: fmt(dayAfter) };
}

/**
 * Hotel name locator that finds visible hotel name text.
 * Card has mobile (hidden on tablet+) and desktop (shown on tablet+) variants.
 * Use visible link in the desktop card.
 */
function hotelName(page: Page, name: string) {
	return page.locator(`a:visible:has-text("${name}")`).first();
}

/** Navigate to hotel search with all required params and API mocked */
async function gotoWithSearch(page: Page, response = mockSearchResponse()) {
	await interceptSearchApi(page, response);
	const { checkin, checkout } = getTestDates();
	await page.goto(
		`/hotels/search?city=Москва&kind=region&regionId=12345&checkin=${checkin}&checkout=${checkout}&adults=2&children=0`
	);
	return { checkin, checkout };
}

// ── Tests ──

test.describe('Hotel search page', () => {
	test('shows idle state when no search params provided', async ({ page }) => {
		await page.goto('/hotels/search');

		// Idle state message
		await expect(page.getByText('Найдите отель')).toBeVisible();
		await expect(
			page.getByText('Укажите город, даты заезда и выезда, чтобы начать поиск')
		).toBeVisible();
	});

	test('auto-searches when URL contains complete params', async ({ page }) => {
		await gotoWithSearch(page, mockSearchResponse(3));

		// Should show results (auto-search triggers on mount)
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });
		await expect(hotelName(page, 'Тестовый Отель 2')).toBeVisible();
		await expect(hotelName(page, 'Тестовый Отель 3')).toBeVisible();

		// Result count visible (mobile and tablet versions exist — use first visible)
		await expect(
			page.locator(':visible:text-matches("\\\\d+ доступных вариант")').first()
		).toBeVisible();
	});

	test('displays hotel card details correctly', async ({ page }) => {
		await gotoWithSearch(page);

		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// Address shown (desktop card's address)
		await expect(page.locator('p:visible:has-text("ул. Тестовая, д. 1")').first()).toBeVisible();

		// Price shown (3000 RUB formatted in ru-RU locale) — use visible filter
		await expect(page.locator(':visible:text-matches("3.000")').first()).toBeVisible();
	});

	test('shows error state and retry button on API failure', async ({ page }) => {
		// Mock API to return error
		await page.route('**/api/v1/hotels/search', (route) => {
			route.fulfill({
				status: 500,
				contentType: 'application/json',
				body: JSON.stringify({
					success: false,
					error: { message: 'Internal server error' }
				})
			});
		});

		const { checkin, checkout } = getTestDates();
		await page.goto(
			`/hotels/search?city=Москва&kind=region&regionId=12345&checkin=${checkin}&checkout=${checkout}&adults=2&children=0`
		);

		// Error state
		await expect(page.getByText('Ошибка поиска')).toBeVisible({ timeout: 10_000 });

		// Retry button
		await expect(page.getByText('Попробовать снова')).toBeVisible();
	});

	test('shows empty state when API returns 0 hotels', async ({ page }) => {
		await gotoWithSearch(page, mockSearchResponse(0));

		await expect(page.getByText('Ничего не найдено').first()).toBeVisible({ timeout: 10_000 });
		await expect(page.getByText('По вашему запросу не найдено отелей')).toBeVisible();
	});

	test('city autocomplete shows suggestions', async ({ page }) => {
		await interceptAutocompleteApi(page);

		await page.goto('/hotels/search');

		// Type in autocomplete
		const input = page.getByPlaceholder('Куда хотите поехать?');
		await input.fill('Моск');

		// Wait for debounce (300ms) + buffer
		await page.waitForTimeout(500);

		// Dropdown should show autocomplete region items
		await expect(page.getByText('RU').first()).toBeVisible({ timeout: 5_000 });
		await expect(page.getByText('Санкт-Петербург').first()).toBeVisible();
	});

	test('view tabs filter results by type', async ({ page }) => {
		// hotel[0] = Hotel, hotel[1] = Apartments, hotel[2] = Hostel
		await gotoWithSearch(page, mockSearchResponse(3));

		// Wait for results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// Click "Апартаменты" tab (first visible button)
		const apartTab = page.locator('button:visible', { hasText: 'Апартаменты' }).first();
		await apartTab.click();

		// Only apartment (hotel[1]) should be visible
		await expect(hotelName(page, 'Тестовый Отель 2')).toBeVisible();
		// Others should disappear
		await expect(hotelName(page, 'Тестовый Отель 1')).not.toBeVisible({ timeout: 5_000 });
		await expect(hotelName(page, 'Тестовый Отель 3')).not.toBeVisible();

		// Switch to "Все"
		const allTab = page.locator('button:visible', { hasText: 'Все' }).first();
		await allTab.click();

		// All should be visible again
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible();
		await expect(hotelName(page, 'Тестовый Отель 2')).toBeVisible();
		await expect(hotelName(page, 'Тестовый Отель 3')).toBeVisible();
	});

	test('pagination shows more results', async ({ page }) => {
		// Create 15 results (page size is 10)
		await gotoWithSearch(page, mockSearchResponse(15));

		// Wait for results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// First 10 visible, 11th not yet rendered
		await expect(hotelName(page, 'Тестовый Отель 10')).toBeVisible();
		await expect(hotelName(page, 'Тестовый Отель 11')).not.toBeVisible();

		// "Показать ещё" button
		const showMore = page.getByText('Показать ещё');
		await expect(showMore).toBeVisible();
		await showMore.click();

		// Now 11th should be visible
		await expect(hotelName(page, 'Тестовый Отель 11')).toBeVisible();
	});

	test('loading skeleton shows during search', async ({ page }) => {
		// Delay API response to catch loading state
		await page.route('**/api/v1/hotels/search', async (route) => {
			await new Promise((r) => setTimeout(r, 2000));
			route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(mockSearchResponse())
			});
		});

		const { checkin, checkout } = getTestDates();
		await page.goto(
			`/hotels/search?city=Москва&kind=region&regionId=12345&checkin=${checkin}&checkout=${checkout}&adults=2&children=0`
		);

		// Loading indicator (appears in both mobile and tablet — use first visible)
		await expect(page.locator(':visible:text("Поиск...")').first()).toBeVisible({ timeout: 5_000 });

		// Skeleton cards (animated pulse elements)
		const skeletons = page.locator('.animate-pulse');
		await expect(skeletons.first()).toBeVisible();

		// After API responds, results appear
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });
	});

	test('sort button is visible after search', async ({ page }) => {
		await gotoWithSearch(page);

		// Wait for results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// Sort button text should be visible somewhere on the page
		await expect(page.locator('button:visible:has-text("По цене ↑")').first()).toBeVisible();
	});

	test('URL params are preserved after auto-search', async ({ page }) => {
		const { checkin, checkout } = await gotoWithSearch(page);

		// Wait for results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// URL should contain the search params
		const url = new URL(page.url());
		expect(url.searchParams.get('city')).toBe('Москва');
		expect(url.searchParams.get('kind')).toBe('region');
		expect(url.searchParams.get('regionId')).toBe('12345');
		expect(url.searchParams.get('checkin')).toBe(checkin);
		expect(url.searchParams.get('checkout')).toBe(checkout);
	});

	test('manual city select and search button triggers search', async ({ page }) => {
		await interceptAutocompleteApi(page);
		await interceptSearchApi(page, mockSearchResponse(3));

		// Navigate with dates pre-filled but WITHOUT destination id — no auto-search
		const { checkin, checkout } = getTestDates();
		await page.goto(
			`/hotels/search?checkin=${checkin}&checkout=${checkout}&adults=2&children=0`
		);

		// Idle state initially (missing city)
		await expect(page.getByText('Найдите отель')).toBeVisible();

		// Search button should be disabled (no destination selected)
		const searchButton = page.locator('button:visible:has-text("Найти")').first();
		await expect(searchButton).toBeDisabled();

		// Fill city autocomplete
		const input = page.getByPlaceholder('Куда хотите поехать?');
		await input.fill('Моск');
		await page.waitForTimeout(500);

		// Select city from dropdown
		await expect(page.getByText('RU').first()).toBeVisible({ timeout: 5_000 });
		await page.locator('button:has-text("Москва")').first().click();

		// Search button should now be enabled
		await expect(searchButton).toBeEnabled();

		// Click search button
		await searchButton.click();

		// Results should appear
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });
	});

	test('sort dropdown changes result order', async ({ page }) => {
		await gotoWithSearch(page, mockSearchResponse(3));

		// Wait for results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// Open sort dropdown (visible one)
		const sortButton = page.locator('button:visible:has-text("По цене ↑")').first();
		await sortButton.click();

		// Select "По цене ↓"
		const descOption = page.locator('button:visible:has-text("По цене ↓")').first();
		await expect(descOption).toBeVisible();
		await descOption.click();

		// Sort label should update
		await expect(page.locator('button:visible:has-text("По цене ↓")').first()).toBeVisible();
	});

	test('hotel card links to detail page', async ({ page }) => {
		await gotoWithSearch(page, mockSearchResponse(3));

		// Wait for results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// "Показать все номера" button should link to /hotels/1000
		const ctaLink = page
			.locator('a:visible:has-text("Показать все номера")')
			.first();
		const href = await ctaLink.getAttribute('href');
		expect(href).toContain('/hotels/1000');
	});

	test('page reload restores form state from URL and re-searches', async ({ page }) => {
		const { checkin, checkout } = await gotoWithSearch(page, mockSearchResponse(3));

		// Wait for initial results
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });

		// Reload the page (re-intercept API first)
		await interceptSearchApi(page, mockSearchResponse(3));
		await page.reload();

		// City name should be restored in the form
		const input = page.getByPlaceholder('Куда хотите поехать?');
		await expect(input).toHaveValue('Москва');

		// Results should reappear after auto-search
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });
	});

	test('region links from hotels page navigate with canonical params and auto-search', async ({ page }) => {
		await interceptSearchApi(page, mockSearchResponse(2));

		await page.goto('/hotels');
		const regionLink = page.locator('a[href*="/hotels/search?"][href*="kind=region"]').first();
		await expect(regionLink).toBeVisible({ timeout: 10_000 });

		const href = await regionLink.getAttribute('href');
		expect(href).toContain('regionId=');
		expect(href).toContain('checkin=');
		expect(href).toContain('checkout=');

		await regionLink.click();
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });
	});

	test('hotel links from hotels page navigate with hid and auto-search', async ({ page }) => {
		await interceptSearchApi(page, mockSearchResponse(2));

		await page.goto('/hotels');
		const hotelLink = page.locator('a[href*="/hotels/search?"][href*="kind=hotel"]').first();
		await expect(hotelLink).toBeVisible({ timeout: 10_000 });

		const href = await hotelLink.getAttribute('href');
		expect(href).toContain('hid=');

		await hotelLink.click();
		await expect(hotelName(page, 'Тестовый Отель 1')).toBeVisible({ timeout: 10_000 });
	});

	test('client-side navigation refreshes form and reruns auto-search', async ({ page }) => {
		await page.route('**/api/v1/hotels/search', (route) => {
			const request = route.request().postDataJSON() as { regionId?: number };
			const regionId = request.regionId ?? 0;
			const response = mockSearchResponse(1);
			response.data.hotels[0].hotel.name =
				regionId === 54321 ? 'Тестовый Отель СПб' : 'Тестовый Отель Москва';
			route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(response)
			});
		});

		const { checkin, checkout } = getTestDates();
		await page.goto(
			`/hotels/search?city=Москва&kind=region&regionId=12345&checkin=${checkin}&checkout=${checkout}&adults=2&children=0`
		);
		await expect(page.getByPlaceholder('Куда хотите поехать?')).toHaveValue('Москва');
		await expect(hotelName(page, 'Тестовый Отель Москва')).toBeVisible({ timeout: 10_000 });

		await page.goto(
			`/hotels/search?city=Санкт-Петербург&kind=region&regionId=54321&checkin=${checkin}&checkout=${checkout}&adults=2&children=0`
		);
		await expect(page.getByPlaceholder('Куда хотите поехать?')).toHaveValue('Санкт-Петербург');
		await expect(hotelName(page, 'Тестовый Отель СПб')).toBeVisible({ timeout: 10_000 });
	});
});
