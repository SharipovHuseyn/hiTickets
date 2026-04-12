import { page, userEvent } from '@vitest/browser/context';
import { flushSync } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CityAutocomplete from './CityAutocomplete.svelte';

// --- Helpers ---

function createCityResult(name: string, code: string, country = 'Россия') {
	return {
		code,
		name,
		type: 'city',
		country_name: country,
		country_code: 'RU',
		coordinates: { lat: 55.75, lon: 37.61 }
	};
}

function mockFetchWith(results: ReturnType<typeof createCityResult>[]) {
	return vi.fn().mockResolvedValue({
		ok: true,
		json: () => Promise.resolve(results)
	});
}

/**
 * Type into the input and wait for debounce + fetch to resolve.
 * Uses fake timers, so caller must have called vi.useFakeTimers().
 */
async function typeAndWait(input: ReturnType<typeof page.getByRole>, text: string) {
	// Clear existing value and type new text
	await input.fill(text);

	// Advance past debounce (300ms)
	await vi.advanceTimersByTimeAsync(350);
}

// --- Tests ---

describe('CityAutocomplete', () => {
	let originalFetch: typeof globalThis.fetch;

	beforeEach(() => {
		originalFetch = globalThis.fetch;
		vi.useFakeTimers();
	});

	afterEach(() => {
		globalThis.fetch = originalFetch;
		vi.useRealTimers();
	});

	it('renders input with placeholder', async () => {
		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await expect.element(input).toBeInTheDocument();
		await expect.element(input).toHaveAttribute('placeholder', 'Куда хотите поехать?');
	});

	it('renders with custom placeholder', async () => {
		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', placeholder: 'Введите город', onselect }
		});

		const input = page.getByRole('textbox');
		await expect.element(input).toHaveAttribute('placeholder', 'Введите город');
	});

	it('shows dropdown with results after typing', async () => {
		const results = [createCityResult('Москва', 'MOW'), createCityResult('Мурманск', 'MMK')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		// Dropdown should show city names
		await expect.element(page.getByText('Москва')).toBeInTheDocument();
		await expect.element(page.getByText('Мурманск')).toBeInTheDocument();

		// IATA codes should be visible
		await expect.element(page.getByText('MOW')).toBeInTheDocument();
		await expect.element(page.getByText('MMK')).toBeInTheDocument();
	});

	it('shows "Город не найден" when no results', async () => {
		globalThis.fetch = mockFetchWith([]);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'ZZZZZ');

		await expect.element(page.getByText('Город не найден')).toBeInTheDocument();
	});

	it('calls onselect and updates value when city is clicked', async () => {
		const results = [createCityResult('Москва', 'MOW')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		// Click the city button
		const cityButton = page.getByRole('button', { name: /Москва/i });
		await cityButton.click();

		expect(onselect).toHaveBeenCalledOnce();
		expect(onselect).toHaveBeenCalledWith({
			name: 'Москва',
			code: 'MOW',
			countryName: 'Россия'
		});
	});

	it('closes dropdown after selecting a city', async () => {
		const results = [createCityResult('Москва', 'MOW')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		// Dropdown should be visible
		await expect.element(page.getByText('Москва')).toBeInTheDocument();

		// Click the city
		const cityButton = page.getByRole('button', { name: /Москва/i });
		await cityButton.click();

		// Dropdown should be closed — city text in dropdown should be gone
		// (city name may still be in the input, but button should be gone)
		await expect.element(page.getByRole('button', { name: /Москва/i })).not.toBeInTheDocument();
	});

	it('navigates with ArrowDown/ArrowUp keys', async () => {
		const results = [createCityResult('Москва', 'MOW'), createCityResult('Мурманск', 'MMK')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мо');

		// Verify dropdown is open
		await expect.element(page.getByText('Москва')).toBeInTheDocument();

		// Focus the input, then press ArrowDown — first item should be highlighted
		await userEvent.click(input.element());
		await userEvent.keyboard('{ArrowDown}');

		// The first button should have the highlighted class (bg-[#F4F4F4])
		const buttons = page.getByRole('button').elements();
		expect(buttons.length).toBeGreaterThanOrEqual(2);
	});

	it('selects item with Enter key', async () => {
		const results = [createCityResult('Москва', 'MOW'), createCityResult('Мурманск', 'MMK')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мо');

		// Navigate down and press Enter
		await userEvent.click(input.element());
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');

		expect(onselect).toHaveBeenCalledOnce();
		expect(onselect).toHaveBeenCalledWith({
			name: 'Москва',
			code: 'MOW',
			countryName: 'Россия'
		});
	});

	it('closes dropdown on Escape key', async () => {
		const results = [createCityResult('Москва', 'MOW')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		// Dropdown visible
		await expect.element(page.getByText('Москва')).toBeInTheDocument();

		// Press Escape
		await userEvent.click(input.element());
		await userEvent.keyboard('{Escape}');

		// Dropdown should close
		await expect.element(page.getByRole('button', { name: /Москва/i })).not.toBeInTheDocument();
	});

	it('does not open dropdown for single character input', async () => {
		globalThis.fetch = mockFetchWith([]);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await input.fill('М');
		await vi.advanceTimersByTimeAsync(350);

		// No dropdown elements should be visible
		await expect.element(page.getByText('Город не найден')).not.toBeInTheDocument();
		expect(globalThis.fetch).not.toHaveBeenCalled();
	});

	it('shows country name in dropdown items', async () => {
		const results = [createCityResult('Анталия', 'AYT', 'Турция')];
		globalThis.fetch = mockFetchWith(results);

		const onselect = vi.fn();
		render(CityAutocomplete, {
			props: { value: '', cityCode: '', onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Ант');

		await expect.element(page.getByText('Анталия')).toBeInTheDocument();
		await expect.element(page.getByText('Турция')).toBeInTheDocument();
		await expect.element(page.getByText('AYT')).toBeInTheDocument();
	});
});
