import { describe, it, expect } from 'vitest';
import { highlightText } from './highlightText';

describe('highlightText', () => {
	it('should highlight matching text', () => {
		const result = highlightText('Москва', 'Мо');
		expect(result).toEqual([
			{ text: 'Мо', highlighted: true },
			{ text: 'сква', highlighted: false }
		]);
	});

	it('should be case insensitive', () => {
		const result = highlightText('Москва', 'мо');
		expect(result).toEqual([
			{ text: 'Мо', highlighted: true },
			{ text: 'сква', highlighted: false }
		]);
	});

	it('should return original text if no match', () => {
		const result = highlightText('Москва', 'Париж');
		expect(result).toEqual([{ text: 'Москва', highlighted: false }]);
	});

	it('should handle empty query', () => {
		const result = highlightText('Москва', '');
		expect(result).toEqual([{ text: 'Москва', highlighted: false }]);
	});

	it('should highlight text in the middle', () => {
		const result = highlightText('Монпелье', 'пел');
		expect(result).toEqual([
			{ text: 'Мон', highlighted: false },
			{ text: 'пел', highlighted: true },
			{ text: 'ье', highlighted: false }
		]);
	});

	it('should highlight entire text if fully matched', () => {
		const result = highlightText('Москва', 'Москва');
		expect(result).toEqual([{ text: 'Москва', highlighted: true }]);
	});
});
