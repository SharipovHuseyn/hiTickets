import { describe, expect, it } from 'vitest';
import { buildCalendarFetchParams } from './tickets-calendar-request';

describe('buildCalendarFetchParams', () => {
	it('builds month, year and monthNumber from currentDate', () => {
		const result = buildCalendarFetchParams({
			origin: 'MOW',
			destination: 'LED',
			currentDate: new Date(2027, 3, 10),
			filterType: 'one-way'
		});

		expect(result.month).toBe('2027-04');
		expect(result.year).toBe(2027);
		expect(result.monthNumber).toBe(4);
		expect(result.origin).toBe('MOW');
		expect(result.destination).toBe('LED');
	});

	it('keeps optional request fields', () => {
		const result = buildCalendarFetchParams({
			origin: 'MOW',
			destination: 'LED',
			currentDate: new Date(2028, 10, 1),
			filterType: 'direct-only',
			currency: 'USD',
			locale: 'en'
		});

		expect(result.month).toBe('2028-11');
		expect(result.filterType).toBe('direct-only');
		expect(result.currency).toBe('USD');
		expect(result.locale).toBe('en');
	});
});
