import { describe, it, expect } from 'vitest';
import { getAirlineLogoUrl } from './airline-logo';

describe('getAirlineLogoUrl', () => {
	it('генерирует корректный URL с дефолтными параметрами', () => {
		const url = getAirlineLogoUrl('UN');
		expect(url).toBe('https://img.wway.io/pics/root/UN@png?exar=1&rs=fit:200:200');
	});

	it('генерирует корректный URL с кастомными размерами', () => {
		const url = getAirlineLogoUrl('SU', 300, 300);
		expect(url).toBe('https://img.wway.io/pics/root/SU@png?exar=1&rs=fit:300:300');
	});

	it('работает с разными IATA кодами', () => {
		const url = getAirlineLogoUrl('BA');
		expect(url).toBe('https://img.wway.io/pics/root/BA@png?exar=1&rs=fit:200:200');
	});

	it('правильно обрабатывает пример из задания', () => {
		const url = getAirlineLogoUrl('UN', 200, 200);
		expect(url).toBe('https://img.wway.io/pics/root/UN@png?exar=1&rs=fit:200:200');
	});
});
