import { describe, it, expect } from 'vitest';
import { filterAndSearch } from './helpers';

/**
 * Тесты для lib/helpers.ts
 * Покрывают функции фильтрации и поиска
 */

describe('lib/helpers.ts', () => {
	// ============================================
	// ТЕСТОВЫЕ ДАННЫЕ
	// ============================================

	const testData = [
		{ name: 'Москва', code: 'MOW' },
		{ name: 'Анталия', code: 'GZT' },
		{ name: 'Стамбул', code: 'IST' },
		{ name: 'Астана', code: 'NQZ' },
		{ name: 'Минск', code: 'MSQ' },
		{ name: 'Киев', code: 'KBP' },
		{ name: 'Сеул', code: 'ICN' },
		{ name: 'Сингапур', code: 'SIN' },
		{ name: 'Сан-Франциско', code: 'SFO' }
	];

	const emptyData: typeof testData = [];

	const dataWithoutName = [
		{ code: 'MOW' },
		{ code: 'GZT' },
		{ code: 'IST' }
	] as any;

	// ============================================
	// ТЕСТЫ filterAndSearch()
	// ============================================

	describe('filterAndSearch() — комбинированная фильтрация и поиск', () => {
		it('должна возвращать оригинальный массив если нет фильтра', () => {
			const result = filterAndSearch(testData, '', '');
			expect(result).toEqual(testData);
			expect(result.length).toBe(testData.length);
		});

		it('должна вернуть пустой массив для пустого входа', () => {
			const result = filterAndSearch(emptyData, '', '');
			expect(result).toEqual([]);
			expect(result.length).toBe(0);
		});

		// --------- ФИЛЬТРАЦИЯ ПО ПЕРВОЙ БУКВЕ ---------

		it('должна фильтровать по первой букве (char="М")', () => {
			const result = filterAndSearch(testData, 'М', '');
			expect(result.length).toBe(2); // Москва, Минск
			expect(result[0].name).toBe('Москва');
			expect(result[1].name).toBe('Минск');
		});

		it('должна фильтровать по первой букве (char="С")', () => {
			const result = filterAndSearch(testData, 'С', '');
			expect(result.length).toBe(4); // Стамбул, Сеул, Сингапур, Сан-Франциско
			const names = result.map((item) => item.name);
			expect(names).toContain('Стамбул');
			expect(names).toContain('Сеул');
			expect(names).toContain('Сингапур');
			expect(names).toContain('Сан-Франциско');
		});

		it('должна фильтровать по первой букве (char="А")', () => {
			const result = filterAndSearch(testData, 'А', '');
			expect(result.length).toBe(2); // Анталия, Астана
			const names = result.map((item) => item.name);
			expect(names).toContain('Анталия');
			expect(names).toContain('Астана');
		});

		it('должна быть регистронезависима при фильтрации по букве', () => {
			const resultLower = filterAndSearch(testData, 'м', '');
			const resultUpper = filterAndSearch(testData, 'М', '');
			expect(resultLower).toEqual(resultUpper);
		});

		it('должна вернуть пустой массив если нет элементов на букву', () => {
			const result = filterAndSearch(testData, 'Ч', '');
			expect(result).toEqual([]);
		});

		// --------- ПОИСК ПО ЗНАЧЕНИЮ ---------

		it('должна искать по подстроке (search="мос")', () => {
			const result = filterAndSearch(testData, '', 'мос');
			expect(result.length).toBe(1);
			expect(result[0].name).toBe('Москва');
		});

		it('должна искать по подстроке (search="ан")', () => {
			const result = filterAndSearch(testData, '', 'ан');
			expect(result.length).toBe(3); // Анталия, Астана, Стамбул
			const names = result.map((item) => item.name);
			expect(names).toContain('Анталия');
			expect(names).toContain('Астана');
			expect(names).toContain('Стамбул');
		});

		it('должна быть регистронезависима при поиске', () => {
			const resultLower = filterAndSearch(testData, '', 'кий');
			const resultUpper = filterAndSearch(testData, '', 'КИЙ');
			expect(resultLower).toEqual(resultUpper);
		});

		it('должна вернуть пустой массив если поиск не совпадает', () => {
			const result = filterAndSearch(testData, '', 'xyz');
			expect(result).toEqual([]);
		});

		// --------- КОМБИНИРОВАННАЯ ФИЛЬТРАЦИЯ И ПОИСК ---------

		it('должна комбинировать фильтр по букве И поиск по значению', () => {
			// Найти города на "С" содержащие "ингапур"
			const result = filterAndSearch(testData, 'С', 'ингапур');
			expect(result.length).toBe(1); // Сингапур
			const names = result.map((item) => item.name);
			expect(names).toContain('Сингапур');
			expect(names).not.toContain('Стамбул');
			expect(names).not.toContain('Сан-Франциско');
		});

		it('должна вернуть пустой массив при конфликте условий', () => {
			// Города на "М" содержащие "дай" - не совпадает
			const result = filterAndSearch(testData, 'М', 'дай');
			expect(result).toEqual([]);
		});

		it('должна корректно работать с разными порядками применения фильтров', () => {
			// Сначала по букве "А", потом поиск "та"
			const result = filterAndSearch(testData, 'А', 'та');
			expect(result.length).toBe(2); // Анталия и Астана оба содержат "та"
			const names = result.map((item) => item.name);
			expect(names).toContain('Анталия');
			expect(names).toContain('Астана');
		});

		// --------- ГРАНИЧНЫЕ СЛУЧАИ ---------

		it('должна игнорировать пустые фильтры (пробелы)', () => {
			const result = filterAndSearch(testData, '   ', '');
			// Фильтр по пробелу не совпадает ни с чем
			expect(result).toEqual([]);
		});

		it('должна работать с одним элементом в массиве', () => {
			const singleItem = [{ name: 'Москва', code: 'MOW' }];
			const result = filterAndSearch(singleItem, 'М', '');
			expect(result.length).toBe(1);
			expect(result[0].name).toBe('Москва');
		});

		it('должна работать с данными без свойства name', () => {
			const result = filterAndSearch(dataWithoutName, 'М', '');
			// Функция должна это обработать и вернуть пустой массив
			expect(result).toEqual([]);
		});

		it('должна работать с очень длинным поисковым запросом (кириллица)', () => {
			const result = filterAndSearch(testData, '', 'сан-');
			expect(result.length).toBe(1);
			expect(result[0].name).toBe('Сан-Франциско');
		});

		it('должна игнорировать поиск по латинским буквам в кириллических названиях', () => {
			const result = filterAndSearch(testData, '', 'san');
			expect(result.length).toBe(0); // Нет совпадений т.к. поиск только в названии
		});

		// --------- ТИПИЗАЦИЯ И ГЕНЕРИКИ ---------

		it('должна работать с любым типом T с свойством name', () => {
			const typedData = [
				{ name: 'Авиакомпания 1', id: 1 },
				{ name: 'Авиакомпания 2', id: 2 },
				{ name: 'Банк 1', id: 3 }
			];
			const result = filterAndSearch(typedData, 'А', '');
			expect(result.length).toBe(2);
			expect(result[0].id).toBe(1);
		});

		// --------- ПРОИЗВОДИТЕЛЬНОСТЬ ---------

		it('должна эффективно работать с большим массивом', () => {
			const largeData = Array.from({ length: 1000 }, (_, i) => ({
				name: `Город ${i}`,
				code: `C${i}`
			}));

			const startTime = performance.now();
			const result = filterAndSearch(largeData, 'Г', 'од 5');
			const endTime = performance.now();

			expect(result.length).toBeGreaterThan(0);
			expect(endTime - startTime).toBeLessThan(100); // Должно выполниться менее чем за 100ms
		});
	});

	// ============================================
	// ИНТЕГРАЦИОННЫЕ ТЕСТЫ
	// ============================================

	describe('Интеграция с реальными сценариями', () => {
		it('сценарий: пользователь выбирает букву "М" и ищет "инск"', () => {
			const result = filterAndSearch(testData, 'М', 'инск');
			expect(result.length).toBe(1);
			expect(result[0].name).toBe('Минск');
		});

		it('сценарий: пользователь ищет "сан" в городах на "С"', () => {
			const result = filterAndSearch(testData, 'С', 'сан');
			expect(result.length).toBe(1);
			expect(result[0].name).toBe('Сан-Франциско');
		});

		it('сценарий: фильтрация, затем очистка поиска', () => {
			const filtered = filterAndSearch(testData, 'С', '');
			expect(filtered.length).toBe(4);

			// Потом добавляем поиск
			const final = filtered.filter((item) =>
				item.name.toLowerCase().includes('ингапур')
			);
			expect(final.length).toBe(1);
		});

		it('сценарий: очистка фильтра и сохранение поиска', () => {
			const result = filterAndSearch(testData, '', 'мин');
			expect(result.length).toBe(1);
			expect(result[0].name).toBe('Минск');
		});

		it('сценарий: быстрое переключение между буквами', () => {
			const resultA = filterAndSearch(testData, 'А', '');
			const resultM = filterAndSearch(testData, 'М', '');
			const resultS = filterAndSearch(testData, 'С', '');

			expect(resultA.length).toBe(2);
			expect(resultM.length).toBe(2);
			expect(resultS.length).toBe(4);

			// Все результаты разные
			expect(resultA).not.toEqual(resultM);
			expect(resultM).not.toEqual(resultS);
		});
	});
});
