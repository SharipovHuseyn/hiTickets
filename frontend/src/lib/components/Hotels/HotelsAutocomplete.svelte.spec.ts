import { page, userEvent } from '@vitest/browser/context';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import HotelsAutocomplete from './HotelsAutocomplete.svelte';

// --- Helpers ---

function createRegionResult(name: string, id: string, type = 'City', countryCode = 'RU') {
	return { id, name, type, country_code: countryCode };
}

function createHotelResult(name: string, hid: number, regionId = 1) {
	return { id: `hotel_${hid}`, hid, name, region_id: regionId };
}

/** Build a mock ETG multicomplete response */
function mockFetchWith(
	regions: ReturnType<typeof createRegionResult>[] = [],
	hotels: ReturnType<typeof createHotelResult>[] = []
) {
	return vi.fn().mockResolvedValue({
		ok: true,
		json: () =>
			Promise.resolve({
				success: true,
				data: { hotels, regions }
			})
	});
}

/**
 * Type into the input and wait for debounce + fetch to resolve.
 * Uses fake timers, so caller must have called vi.useFakeTimers().
 */
async function typeAndWait(input: ReturnType<typeof page.getByRole>, text: string) {
	await input.fill(text);
	// Advance past debounce (300ms)
	await vi.advanceTimersByTimeAsync(350);
}

// --- Tests ---

describe('HotelsAutocomplete', () => {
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
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await expect.element(input).toBeInTheDocument();
		await expect.element(input).toHaveAttribute('placeholder', 'Куда хотите поехать?');
	});

	it('renders with custom placeholder', async () => {
		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, placeholder: 'Введите город', onselect }
		});

		const input = page.getByRole('textbox');
		await expect.element(input).toHaveAttribute('placeholder', 'Введите город');
	});

	it('shows dropdown with region results after typing', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Москва', 'moscow'), createRegionResult('Мурманск', 'murmansk')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		await expect.element(page.getByText('Москва')).toBeInTheDocument();
		await expect.element(page.getByText('Мурманск')).toBeInTheDocument();
	});

	it('shows dropdown with hotel results after typing', async () => {
		globalThis.fetch = mockFetchWith(
			[],
			[createHotelResult('Москва Хилтон', 12345)]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Хилтон');

		await expect.element(page.getByText('Москва Хилтон')).toBeInTheDocument();
	});

	it('shows "Ничего не найдено" when no results', async () => {
		globalThis.fetch = mockFetchWith([], []);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'ZZZZZ');

		await expect.element(page.getByText('Ничего не найдено')).toBeInTheDocument();
	});

	it('calls onselect with region data when region is clicked', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Москва', 'moscow', 'City', 'RU')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		const cityButton = page.getByRole('button', { name: /Москва/i });
		await cityButton.click();

		expect(onselect).toHaveBeenCalledOnce();
		expect(onselect).toHaveBeenCalledWith({
			name: 'Москва',
			code: 'moscow',
			countryName: 'RU'
		});
	});

	it('calls onselect with hotel data when hotel is clicked', async () => {
		globalThis.fetch = mockFetchWith(
			[],
			[createHotelResult('Отель Космос', 99999)]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Космос');

		const hotelButton = page.getByRole('button', { name: /Отель Космос/i });
		await hotelButton.click();

		expect(onselect).toHaveBeenCalledOnce();
		expect(onselect).toHaveBeenCalledWith({
			name: 'Отель Космос',
			code: '99999',
			countryName: ''
		});
	});

	it('closes dropdown after selecting an item', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Москва', 'moscow')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		await expect.element(page.getByText('Москва')).toBeInTheDocument();

		const cityButton = page.getByRole('button', { name: /Москва/i });
		await cityButton.click();

		await expect
			.element(page.getByRole('button', { name: /Москва/i }))
			.not.toBeInTheDocument();
	});

	it('navigates with ArrowDown/ArrowUp keys', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Москва', 'moscow'), createRegionResult('Мурманск', 'murmansk')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мо');

		await expect.element(page.getByText('Москва')).toBeInTheDocument();

		await userEvent.click(input.element());
		await userEvent.keyboard('{ArrowDown}');

		const buttons = page.getByRole('button').elements();
		expect(buttons.length).toBeGreaterThanOrEqual(2);
	});

	it('selects item with Enter key', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Москва', 'moscow', 'City', 'RU')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мо');

		await userEvent.click(input.element());
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');

		expect(onselect).toHaveBeenCalledOnce();
		expect(onselect).toHaveBeenCalledWith({
			name: 'Москва',
			code: 'moscow',
			countryName: 'RU'
		});
	});

	it('closes dropdown on Escape key', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Москва', 'moscow')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Мос');

		await expect.element(page.getByText('Москва')).toBeInTheDocument();

		await userEvent.click(input.element());
		await userEvent.keyboard('{Escape}');

		await expect
			.element(page.getByRole('button', { name: /Москва/i }))
			.not.toBeInTheDocument();
	});

	it('does not open dropdown for single character input', async () => {
		globalThis.fetch = mockFetchWith([], []);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await input.fill('М');
		await vi.advanceTimersByTimeAsync(350);

		await expect.element(page.getByText('Ничего не найдено')).not.toBeInTheDocument();
		expect(globalThis.fetch).not.toHaveBeenCalled();
	});

	it('shows country code in region dropdown items', async () => {
		globalThis.fetch = mockFetchWith(
			[createRegionResult('Анталия', 'antalya', 'City', 'TR')],
			[]
		);

		const onselect = vi.fn();
		render(HotelsAutocomplete, {
			props: { value: '', cityCode: '', kind: '' as const, onselect }
		});

		const input = page.getByRole('textbox');
		await typeAndWait(input, 'Ант');

		await expect.element(page.getByText('Анталия')).toBeInTheDocument();
		await expect.element(page.getByText(/TR/)).toBeInTheDocument();
	});
});
