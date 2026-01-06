import { describe, it, expect, beforeEach } from 'vitest';
import { cn, currencyData, localStorageKeys, initialCurrency } from './utils';
import type { Currency } from './types';

/**
 * Тесты для lib/utils.ts
 * Покрывают:
 * - cn() — утилита для слияния и приоритизации классов Tailwind
 * - currencyData — массив доступных валют
 * - localStorageKeys — ключи для работы с localStorage
 */

describe('lib/utils.ts', () => {
	// ============================================
	// 1. ТЕСТЫ ДЛЯ cn() - MERGE TAILWIND CLASSES
	// ============================================

	describe('cn() — классы Tailwind', () => {
		it('должна объединять простые классы', () => {
			const result = cn('px-2', 'py-1');
			expect(result).toBe('px-2 py-1');
		});

		it('должна применять приоритет Tailwind при конфликте (twMerge)', () => {
			// p-4 и p-2 конфликтуют — побеждает последний
			const result = cn('p-4', 'p-2');
			expect(result).toBe('p-2');
		});

		it('должна обрабатывать условные классы (объекты clsx)', () => {
			const result = cn('text-base', { 'font-bold': true, 'text-red-500': false });
			expect(result).toBe('text-base font-bold');
		});

		it('должна игнорировать undefined и null', () => {
			const result = cn('p-4', undefined, 'text-white', null);
			expect(result).toBe('p-4 text-white');
		});

		it('должна обрабатывать массивы классов', () => {
			const result = cn(['px-2', 'py-1'], 'text-center');
			expect(result).toContain('px-2');
			expect(result).toContain('py-1');
			expect(result).toContain('text-center');
		});

		it('должна корректно работать с пустыми аргументами', () => {
			const result = cn('', 'text-lg', '');
			expect(result).toBe('text-lg');
		});

		it('должна разрешать конфликты ширины (w-4 vs w-full)', () => {
			const result = cn('w-4', 'w-full');
			expect(result).toBe('w-full');
		});

		it('должна разрешать конфликты цвета текста', () => {
			const result = cn('text-white', 'text-gray-500');
			expect(result).toBe('text-gray-500');
		});
	});

	// ============================================
	// 2. ТЕСТЫ ДЛЯ currencyData
	// ============================================

	describe('currencyData — массив валют', () => {
		it('должна быть непустой массив', () => {
			expect(Array.isArray(currencyData)).toBe(true);
			expect(currencyData.length).toBeGreaterThan(0);
		});

		it('должна содержать объекты с обязательными полями', () => {
			currencyData.forEach((currency) => {
				expect(currency).toHaveProperty('name');
				expect(currency).toHaveProperty('code');
				expect(currency).toHaveProperty('Icon');
				expect(currency).toHaveProperty('symbol');
			});
		});

		it('все коды валют должны быть строками из 2-3 символов', () => {
			currencyData.forEach((currency) => {
				expect(typeof currency.code).toBe('string');
				expect(currency.code.length).toBeGreaterThanOrEqual(2);
				expect(currency.code.length).toBeLessThanOrEqual(3);
			});
		});

		it('все имена должны быть непустыми строками', () => {
			currencyData.forEach((currency) => {
				expect(typeof currency.name).toBe('string');
				expect(currency.name.length).toBeGreaterThan(0);
			});
		});

		it('все символы должны быть непустыми строками', () => {
			currencyData.forEach((currency) => {
				expect(typeof currency.symbol).toBe('string');
				expect(currency.symbol.length).toBeGreaterThan(0);
			});
		});

		it('Icon должна быть функция или компонент', () => {
			currencyData.forEach((currency) => {
				expect(typeof currency.Icon).toBe('function');
			});
		});

		it('должна содержать RUB (рубль) как первый элемент', () => {
			expect(currencyData[0].code).toBe('RUB');
			expect(currencyData[0].name).toBe('Российский рубль');
			expect(currencyData[0].symbol).toBe('₽');
		});

		it('должна содержать все необходимые валюты', () => {
			const codes = currencyData.map((c) => c.code);
			expect(codes).toContain('RUB'); // Российский рубль
			expect(codes).toContain('AMD'); // Армянский драм
			expect(codes).toContain('AZN'); // Азербайджанский манат
			expect(codes).toContain('KGS'); // Киргизский сом
			expect(codes).toContain('KZT'); // Казахстанский тенге
			expect(codes).toContain('BYN'); // Белорусский рубль
			expect(codes).toContain('UAH'); // Украинская гривна
			expect(codes).toContain('UZS'); // Узбекский сом
			expect(codes).toContain('TRY'); // Турецкая лира
		});

		it('не должно быть дубликатов кодов валют', () => {
			const codes = currencyData.map((c) => c.code);
			const uniqueCodes = new Set(codes);
			expect(codes.length).toBe(uniqueCodes.size);
		});
	});

	// ============================================
	// 3. ТЕСТЫ ДЛЯ localStorageKeys
	// ============================================

	describe('localStorageKeys — ключи localStorage', () => {
		it('должна быть объект', () => {
			expect(typeof localStorageKeys).toBe('object');
			expect(localStorageKeys).not.toBeNull();
		});

		it('должна содержать ключ currency', () => {
			expect(localStorageKeys).toHaveProperty('currency');
		});

		it('ключ currency должен быть строкой', () => {
			expect(typeof localStorageKeys.currency).toBe('string');
		});

		it('ключ currency должен содержать префикс @hitickets', () => {
			expect(localStorageKeys.currency).toContain('@hitickets');
		});

		it('ключ currency должен быть формата @hitickets/active-currency', () => {
			expect(localStorageKeys.currency).toBe('@hitickets/active-currency');
		});

		it('ключ currency валиден для использования как ключ объекта', () => {
			// Проверяем, что ключ валидный и может использоваться в объектах
			const storage: Record<string, string> = {};
			const testValue = 'USD';
			storage[localStorageKeys.currency] = testValue;

			expect(storage[localStorageKeys.currency]).toBe(testValue);
		});
	});

	// ============================================
	// 4. ТЕСТЫ ДЛЯ initialCurrency
	// ============================================

	describe('initialCurrency — начальная валюта', () => {
		it('должна быть объект типа Currency', () => {
			expect(typeof initialCurrency).toBe('object');
			expect(initialCurrency).not.toBeNull();
		});

		it('должна иметь обязательные поля name, code и Icon', () => {
			expect(initialCurrency).toHaveProperty('name');
			expect(initialCurrency).toHaveProperty('code');
			expect(initialCurrency).toHaveProperty('Icon');
		});

		it('должна быть русским рублём (RUB)', () => {
			expect(initialCurrency.code).toBe('RUB');
			expect(initialCurrency.name).toBe('Российский рубль');
		});

		it('должна совпадать с первым элементом currencyData', () => {
			expect(initialCurrency.code).toBe(currencyData[0].code);
			expect(initialCurrency.name).toBe(currencyData[0].name);
		});

		it('Icon должна быть той же компонентой, что и в currencyData[0]', () => {
			expect(initialCurrency.Icon).toBe(currencyData[0].Icon);
		});

		it('initialCurrency используется как дефолтное значение для выбора валюты', () => {
			// Проверяем, что объект имеет ожидаемые свойства
			const hasCurrencyCode = 'code' in initialCurrency;
			const hasIcon = 'Icon' in initialCurrency;
			expect(hasCurrencyCode && hasIcon).toBe(true);
		});
	});

	// ============================================
	// 5. ИНТЕГРАЦИОННЫЕ ТЕСТЫ
	// ============================================

	describe('Интеграция компонентов utils', () => {
		it('должно быть возможно найти валюту по коду из currencyData', () => {
			const targetCode = 'KZT';
			const foundCurrency = currencyData.find((c) => c.code === targetCode);

			expect(foundCurrency).toBeDefined();
			expect(foundCurrency?.code).toBe(targetCode);
		});

		it('должно быть возможно получить код валюты для сохранения в хранилище', () => {
			const testCurrencyCode = 'BYN';
			const storedKey = localStorageKeys.currency;
			
			// Имитируем сохранение кода валюты в объект (как в localStorage)
			const mockStorage: Record<string, string> = {};
			mockStorage[storedKey] = testCurrencyCode;

			const foundCurrency = currencyData.find((c) => c.code === mockStorage[storedKey]);
			expect(foundCurrency).toBeDefined();
			expect(foundCurrency?.code).toBe(testCurrencyCode);
		});

		it('cn() должна использоваться для формирования классов компонентов с валютами', () => {
			// Пример использования cn() с условной логикой для валютных компонентов
			const isSelected = true;
			const result = cn('p-4 rounded', {
				'bg-blue-500 text-white': isSelected,
				'bg-gray-200 text-gray-700': !isSelected
			});

			expect(result).toContain('p-4');
			expect(result).toContain('rounded');
			expect(result).toContain('bg-blue-500');
			expect(result).toContain('text-white');
		});
	});
});
