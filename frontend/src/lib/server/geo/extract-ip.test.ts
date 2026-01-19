// frontend/src/lib/server/geo/extract-ip.test.ts

import { describe, it, expect } from 'vitest';
import { getClientIP, extractGeoFromHeaders, isLocalIP } from './extract-ip';

describe('getClientIP', () => {
	it('должен извлекать IP из cf-connecting-ip (Cloudflare)', () => {
		const headers = new Headers({
			'cf-connecting-ip': '185.127.225.123'
		});

		expect(getClientIP(headers)).toBe('185.127.225.123');
	});

	it('должен извлекать IP из x-forwarded-for (Traefik)', () => {
		const headers = new Headers({
			'x-forwarded-for': '185.127.225.123, 192.168.1.1'
		});

		expect(getClientIP(headers)).toBe('185.127.225.123');
	});

	it('должен извлекать IP из x-real-ip (direct connection)', () => {
		const headers = new Headers({
			'x-real-ip': '185.127.225.123'
		});

		expect(getClientIP(headers)).toBe('185.127.225.123');
	});

	it('должен возвращать localhost как fallback', () => {
		const headers = new Headers();

		expect(getClientIP(headers)).toBe('127.0.0.1');
	});

	it('должен выбирать cf-connecting-ip с приоритетом', () => {
		const headers = new Headers({
			'cf-connecting-ip': '1.1.1.1',
			'x-forwarded-for': '2.2.2.2',
			'x-real-ip': '3.3.3.3'
		});

		expect(getClientIP(headers)).toBe('1.1.1.1');
	});
});

describe('extractGeoFromHeaders', () => {
	it('должен извлекать все Cloudflare заголовки', () => {
		const headers = new Headers({
			'cf-connecting-ip': '185.127.225.123',
			'cf-ipcountry': 'GE',
			'cf-ipcity': 'Batumi',
			'cf-region': 'Adjara',
			'cf-timezone': 'Asia/Tbilisi'
		});

		const geo = extractGeoFromHeaders(headers);

		expect(geo).toEqual({
			ip: '185.127.225.123',
			country: 'GE',
			city: 'Batumi',
			region: 'Adjara',
			timezone: 'Asia/Tbilisi'
		});
	});

	it('должен работать с custom GeoIP заголовками', () => {
		const headers = new Headers({
			'x-forwarded-for': '185.127.225.123',
			'x-geo-country': 'GE',
			'x-geo-city': 'Batumi'
		});

		const geo = extractGeoFromHeaders(headers);

		expect(geo.country).toBe('GE');
		expect(geo.city).toBe('Batumi');
	});

	it('должен возвращать null для отсутствующих данных', () => {
		const headers = new Headers({
			'x-real-ip': '127.0.0.1'
		});

		const geo = extractGeoFromHeaders(headers);

		expect(geo.country).toBeNull();
		expect(geo.city).toBeNull();
		expect(geo.region).toBeNull();
		expect(geo.timezone).toBeNull();
	});
});

describe('isLocalIP', () => {
	it('должен определять localhost', () => {
		expect(isLocalIP('127.0.0.1')).toBe(true);
		expect(isLocalIP('localhost')).toBe(true);
		expect(isLocalIP('::1')).toBe(true);
		expect(isLocalIP('::ffff:127.0.0.1')).toBe(true);
	});

	it('должен определять приватные сети', () => {
		expect(isLocalIP('192.168.1.1')).toBe(true);
		expect(isLocalIP('10.0.0.1')).toBe(true);
		expect(isLocalIP('172.16.0.1')).toBe(true);
	});

	it('должен возвращать false для публичных IP', () => {
		expect(isLocalIP('185.127.225.123')).toBe(false);
		expect(isLocalIP('8.8.8.8')).toBe(false);
		expect(isLocalIP('1.1.1.1')).toBe(false);
	});
});
