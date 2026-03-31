import { describe, it, expect } from 'vitest';
import { interpolate } from './template';

describe('interpolate', () => {
	describe('string interpolation', () => {
		it('replaces single variable', () => {
			const result = interpolate('Hello, {{name}}!', { name: 'World' });
			expect(result).toBe('Hello, World!');
		});

		it('replaces multiple variables', () => {
			const result = interpolate('{{greeting}}, {{name}}!', {
				greeting: 'Hi',
				name: 'Alice'
			});
			expect(result).toBe('Hi, Alice!');
		});

		it('handles nested object paths', () => {
			const result = interpolate('City: {{location.city}}, Country: {{location.country}}', {
				location: { city: 'Moscow', country: 'Russia' }
			});
			expect(result).toBe('City: Moscow, Country: Russia');
		});

		it('handles deep nested paths', () => {
			const result = interpolate('{{user.profile.address.city}}', {
				user: { profile: { address: { city: 'Berlin' } } }
			});
			expect(result).toBe('Berlin');
		});

		it('preserves placeholder when value is missing', () => {
			const result = interpolate('Hello, {{name}}!', {});
			expect(result).toBe('Hello, {{name}}!');
		});

		it('preserves placeholder for undefined nested path', () => {
			const result = interpolate('{{user.missing.key}}', { user: {} });
			expect(result).toBe('{{user.missing.key}}');
		});

		it('handles numbers', () => {
			const result = interpolate('Price: {{price}}', { price: 100 });
			expect(result).toBe('Price: 100');
		});

		it('handles booleans', () => {
			const result = interpolate('Active: {{active}}', { active: true });
			expect(result).toBe('Active: true');
		});

		it('handles whitespace in placeholders', () => {
			const result = interpolate('{{ key }}', { key: 'value' });
			expect(result).toBe('value');
		});

		it('handles multiple occurrences of same variable', () => {
			const result = interpolate('{{x}} + {{x}} = {{result}}', { x: 2, result: 4 });
			expect(result).toBe('2 + 2 = 4');
		});

		it('returns original string when no placeholders', () => {
			const result = interpolate('No variables here', { key: 'value' });
			expect(result).toBe('No variables here');
		});
	});

	describe('object interpolation', () => {
		it('interpolates all string values in object', () => {
			const result = interpolate(
				{
					title: 'Welcome, {{name}}!',
					description: 'User: {{name}}'
				},
				{ name: 'Bob' }
			);
			expect(result).toEqual({
				title: 'Welcome, Bob!',
				description: 'User: Bob'
			});
		});

		it('preserves non-string values', () => {
			const result = interpolate(
				{
					title: '{{name}}',
					count: 42,
					active: true,
					nothing: null
				},
				{ name: 'Test' }
			);
			expect(result).toEqual({
				title: 'Test',
				count: 42,
				active: true,
				nothing: null
			});
		});

		it('handles nested objects', () => {
			const result = interpolate(
				{
					user: {
						greeting: 'Hello, {{name}}!',
						profile: {
							bio: 'About {{name}}'
						}
					}
				},
				{ name: 'Charlie' }
			);
			expect(result).toEqual({
				user: {
					greeting: 'Hello, Charlie!',
					profile: {
						bio: 'About Charlie'
					}
				}
			});
		});

		it('handles arrays in objects', () => {
			const result = interpolate(
				{
					items: ['{{a}}', '{{b}}', '{{c}}']
				},
				{ a: '1', b: '2', c: '3' }
			);
			expect(result).toEqual({
				items: ['1', '2', '3']
			});
		});

		it('handles mixed arrays with objects', () => {
			const result = interpolate(
				{
					items: [{ name: '{{item1}}' }, { name: '{{item2}}' }, 'plain']
				},
				{ item1: 'First', item2: 'Second' }
			);
			expect(result).toEqual({
				items: [{ name: 'First' }, { name: 'Second' }, 'plain']
			});
		});
	});

	describe('array interpolation', () => {
		it('interpolates string array', () => {
			const result = interpolate(['{{a}}', '{{b}}', '{{c}}'], {
				a: 'one',
				b: 'two',
				c: 'three'
			});
			expect(result).toEqual(['one', 'two', 'three']);
		});

		it('interpolates array of objects', () => {
			const result = interpolate([{ title: '{{name}} - 1' }, { title: '{{name}} - 2' }], {
				name: 'Item'
			});
			expect(result).toEqual([{ title: 'Item - 1' }, { title: 'Item - 2' }]);
		});

		it('preserves non-string array items', () => {
			const result = interpolate(['{{text}}', 42, true, null], { text: 'Hello' });
			expect(result).toEqual(['Hello', 42, true, null]);
		});
	});

	describe('edge cases', () => {
		it('handles empty template string', () => {
			const result = interpolate('', { key: 'value' });
			expect(result).toBe('');
		});

		it('handles empty data object', () => {
			const result = interpolate('{{key}}', {});
			expect(result).toBe('{{key}}');
		});

		it('handles null values in data', () => {
			const result = interpolate('{{value}}', { value: null });
			expect(result).toBe('{{value}}');
		});

		it('handles undefined values in data', () => {
			const result = interpolate('{{value}}', { value: undefined });
			expect(result).toBe('{{value}}');
		});

		it('handles special characters in values', () => {
			const result = interpolate('{{text}}', { text: '<script>alert("xss")</script>' });
			expect(result).toBe('<script>alert("xss")</script>');
		});

		it('handles unicode characters', () => {
			const result = interpolate('{{emoji}}', { emoji: '🚀' });
			expect(result).toBe('🚀');
		});

		it('handles empty object', () => {
			const result = interpolate({}, { key: 'value' });
			expect(result).toEqual({});
		});

		it('handles empty array', () => {
			const result = interpolate([], { key: 'value' });
			expect(result).toEqual([]);
		});
	});

	describe('real-world CMS scenarios', () => {
		it('interpolates SEO title with site name', () => {
			const result = interpolate('{{pageTitle}} — {{siteName}}', {
				pageTitle: 'Авиабилеты Москва - Санкт-Петербург',
				siteName: 'hitickets.ru'
			});
			expect(result).toBe('Авиабилеты Москва - Санкт-Петербург — hitickets.ru');
		});

		it('interpolates route description', () => {
			const result = interpolate(
				'Купить авиабилеты {{origin.name}} — {{destination.name}} от {{minPrice}} ₽',
				{
					origin: { name: 'Москва' },
					destination: { name: 'Сочи' },
					minPrice: 5500
				}
			);
			expect(result).toBe('Купить авиабилеты Москва — Сочи от 5500 ₽');
		});

		it('interpolates page content object', () => {
			const result = interpolate(
				{
					hero: {
						title: 'Рейсы {{origin}} - {{destination}}',
						subtitle: 'Найдено {{count}} билетов'
					},
					meta: {
						title: '{{origin}} {{destination}} | {{siteName}}',
						description: 'Билеты от {{price}}₽'
					}
				},
				{
					origin: 'MOW',
					destination: 'LED',
					count: 42,
					siteName: 'hitickets.ru',
					price: 3000
				}
			);
			expect(result).toEqual({
				hero: {
					title: 'Рейсы MOW - LED',
					subtitle: 'Найдено 42 билетов'
				},
				meta: {
					title: 'MOW LED | hitickets.ru',
					description: 'Билеты от 3000₽'
				}
			});
		});
	});
});
