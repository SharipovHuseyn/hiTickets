// frontend/src/lib/server/geo/country-mapping.test.ts

import { describe, it, expect } from 'vitest';
import { COUNTRY_TO_CITY, DEFAULT_CITY, getCityFromCountry } from './country-mapping';

describe('COUNTRY_TO_CITY', () => {
	it('должен содержать маппинг для СНГ стран', () => {
		expect(COUNTRY_TO_CITY.RU).toBe('MOW');
		expect(COUNTRY_TO_CITY.GE).toBe('TBS');
		expect(COUNTRY_TO_CITY.KZ).toBe('ALA');
		expect(COUNTRY_TO_CITY.UA).toBe('IEV');
	});

	it('должен содержать маппинг для популярных стран', () => {
		expect(COUNTRY_TO_CITY.US).toBe('NYC');
		expect(COUNTRY_TO_CITY.GB).toBe('LON');
		expect(COUNTRY_TO_CITY.TR).toBe('IST');
		expect(COUNTRY_TO_CITY.AE).toBe('DXB');
	});

	it('должен иметь валидные IATA коды (3 символа)', () => {
		Object.values(COUNTRY_TO_CITY).forEach((iata) => {
			expect(iata).toHaveLength(3);
			expect(iata).toMatch(/^[A-Z]{3}$/);
		});
	});
});

describe('getCityFromCountry', () => {
	it('должен возвращать IATA код для известной страны', () => {
		expect(getCityFromCountry('GE')).toBe('TBS');
		expect(getCityFromCountry('RU')).toBe('MOW');
		expect(getCityFromCountry('TR')).toBe('IST');
	});

	it('должен работать с lowercase кодами', () => {
		expect(getCityFromCountry('ge')).toBe('TBS');
		expect(getCityFromCountry('ru')).toBe('MOW');
	});

	it('должен возвращать дефолтный город для неизвестной страны', () => {
		expect(getCityFromCountry('XX')).toBe(DEFAULT_CITY);
		expect(getCityFromCountry('ZZ')).toBe(DEFAULT_CITY);
		expect(getCityFromCountry('')).toBe(DEFAULT_CITY);
	});

	it('DEFAULT_CITY должен быть валидным IATA кодом', () => {
		expect(DEFAULT_CITY).toHaveLength(3);
		expect(DEFAULT_CITY).toMatch(/^[A-Z]{3}$/);
	});
});
