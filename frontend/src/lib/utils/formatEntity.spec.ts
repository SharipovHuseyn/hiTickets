import { describe, it, expect } from 'vitest';
import { formatEntity, formatEntityName, formatEntityCode } from './formatEntity';
import type { EnrichedEntity } from '$lib/api/flights';

/**
 * Тесты для lib/utils/formatEntity.ts
 * Покрывают функции форматирования сущностей
 */

describe('lib/utils/formatEntity.ts', () => {
	// ============================================
	// ТЕСТОВЫЕ ДАННЫЕ
	// ============================================

	const mockEntity = {
		name: 'Москва',
		iataCode: 'MOW'
	};

	const mockEntityWithoutName = {
		iataCode: 'SIN'
	} as EnrichedEntity;

	const mockEntityWithoutCode = {
		name: 'Сингапур'
	} as EnrichedEntity;

	const mockEntityBothUndefined = {} as EnrichedEntity;

	const mockEntityEmptyStrings = {
		name: '',
		iataCode: ''
	};

	const mockEntityWithSpaces = {
		name: '  Москва  ',
		iataCode: '  MOW  '
	};

	const mockEntitySpecialChars = {
		name: 'Сан-Франциско',
		iataCode: 'SFO-USA'
	};

	// ============================================
	// formatEntity() ТЕСТЫ
	// ============================================

	describe('formatEntity() — полное форматирование', () => {
		it('должна возвращать "Name (CODE)" для полной сущности', () => {
			const result = formatEntity(mockEntity);
			expect(result).toBe('Москва (MOW)');
		});

		it('должна возвращать только код если нет name', () => {
			const result = formatEntity(mockEntityWithoutName);
			expect(result).toBe('SIN');
		});

		it('должна возвращать "Name (undefined)" если нет code', () => {
			const result = formatEntity(mockEntityWithoutCode);
			expect(result).toBe('Сингапур (undefined)');
		});

		it('должна возвращать undefined если нет ни name ни code', () => {
			const result = formatEntity(mockEntityBothUndefined);
			expect(result).toBe(undefined);
		});

		it('должна возвращать "—" для undefined', () => {
			const result = formatEntity(undefined as any);
			expect(result).toBe('—');
		});

		it('должна возвращать "—" для null', () => {
			const result = formatEntity(null as any);
			expect(result).toBe('—');
		});

		it('должна не изменять пробелы в name и code', () => {
			const result = formatEntity(mockEntityWithSpaces);
			expect(result).toBe('  Москва   (  MOW  )');
		});

		it('должна корректно форматировать сущности со спец-символами', () => {
			const result = formatEntity(mockEntitySpecialChars);
			expect(result).toBe('Сан-Франциско (SFO-USA)');
		});

		it('должна возвращать пустую строку для пустых строк', () => {
			const result = formatEntity(mockEntityEmptyStrings);
			expect(result).toBe('');
		});

		it('должна работать с очень длинным именем', () => {
			const longEntity = {
				name: 'Международный аэропорт имени Шереметьева-1',
				iataCode: 'SVO'
			};
			const result = formatEntity(longEntity);
			expect(result).toBe('Международный аэропорт имени Шереметьева-1 (SVO)');
		});

		it('должна работать с числовыми кодами', () => {
			const numEntity = {
				name: 'Test City',
				iataCode: 123
			};
			const result = formatEntity(numEntity as any);
			expect(result).toBe('Test City (123)');
		});

		it('должна работать с логическими значениями', () => {
			const boolEntity = {
				name: 'City',
				iataCode: true
			};
			const result = formatEntity(boolEntity as any);
			expect(result).toBe('City (true)');
		});

		// --------- ГРАНИЧНЫЕ СЛУЧАИ ---------

		it('должна работать с только пробелами в name', () => {
			const result = formatEntity({ name: '   ', iataCode: 'MOW' });
			expect(result).toBe('    (MOW)');
		});

		it('должна работать с только пробелами в code', () => {
			const result = formatEntity({ name: 'Москва', iataCode: '   ' });
			expect(result).toBe('Москва (   )');
		});

		it('должна обрабатывать объект без свойств', () => {
			const result = formatEntity({} as EnrichedEntity);
			expect(result).toBe(undefined);
		});

		it('должна работать с дополнительными свойствами', () => {
			const enrichedEntity = {
				name: 'Москва',
				iataCode: 'MOW',
				country: 'Россия',
				timezone: 'MSK'
			};
			const result = formatEntity(enrichedEntity);
			expect(result).toBe('Москва (MOW)');
		});

		// --------- ИНТЕГРАЦИЯ С РЕАЛЬНЫМИ ТИПАМИ ---------

		it('должна работать с EnrichedEntity типом (мок)', () => {
			const enrichedEntity: any = {
				name: 'Москва',
				iataCode: 'MOW',
				country: 'Россия',
				timezone: 'MSK',
				flights: 125
			};
			const result = formatEntity(enrichedEntity);
			expect(result).toBe('Москва (MOW)');
		});
	});

	// ============================================
	// formatEntityName() ТЕСТЫ
	// ============================================

	describe('formatEntityName() — только имя', () => {
		it('должна возвращать name если он есть', () => {
			const result = formatEntityName(mockEntity);
			expect(result).toBe('Москва');
		});

		it('должна возвращать code если нет name', () => {
			const result = formatEntityName(mockEntityWithoutName);
			expect(result).toBe('SIN');
		});

		it('должна возвращать undefined если нет ни name ни code', () => {
			const result = formatEntityName(mockEntityBothUndefined);
			expect(result).toBe(undefined);
		});

		it('должна возвращать "—" для undefined', () => {
			const result = formatEntityName(undefined as any);
			expect(result).toBe('—');
		});

		it('должна возвращать "—" для null', () => {
			const result = formatEntityName(null as any);
			expect(result).toBe('—');
		});

		it('должна не форматировать, просто возвращать как есть', () => {
			const result = formatEntityName(mockEntityWithSpaces);
			expect(result).toBe('  Москва  ');
		});

		it('должна возвращать пустую строку для пустых строк', () => {
			const result = formatEntityName(mockEntityEmptyStrings);
			expect(result).toBe(''); // Пустой name считается falsy, возвращает пустой code
		});

		it('должна работать со спец-символами', () => {
			const result = formatEntityName(mockEntitySpecialChars);
			expect(result).toBe('Сан-Франциско');
		});

		it('должна работать с очень длинным именем', () => {
			const longEntity = {
				name: 'Очень длинное название которое может содержать много символов',
				iataCode: 'LNG'
			};
			const result = formatEntityName(longEntity);
			expect(result).toBe('Очень длинное название которое может содержать много символов');
		});

		it('должна предпочитать name когда оба присутствуют', () => {
			const result = formatEntityName(mockEntity);
			expect(result).toBe('Москва');
			expect(result).not.toBe('MOW');
		});

		it('должна работать с дополнительными свойствами', () => {
			const enrichedEntity = {
				name: 'Москва',
				iataCode: 'MOW',
				country: 'Россия'
			};
			const result = formatEntityName(enrichedEntity);
			expect(result).toBe('Москва');
		});

		// --------- ГРАНИЧНЫЕ СЛУЧАИ ---------

		it('должна возвращать пробелы если они есть в name', () => {
			const result = formatEntityName({ name: '   ', iataCode: 'MOW' });
			expect(result).toBe('   ');
		});

		it('должна возвращать code если name пуст', () => {
			const result = formatEntityName({ name: '', iataCode: 'MOW' });
			expect(result).toBe('MOW');
		});
	});

	// ============================================
	// formatEntityCode() ТЕСТЫ
	// ============================================

	describe('formatEntityCode() — только код', () => {
		it('должна возвращать code если он есть', () => {
			const result = formatEntityCode(mockEntity);
			expect(result).toBe('MOW');
		});

		it('должна возвращать undefined если нет code', () => {
			const result = formatEntityCode(mockEntityWithoutCode);
			expect(result).toBe(undefined);
		});

		it('должна возвращать undefined если нет ни name ни code', () => {
			const result = formatEntityCode(mockEntityBothUndefined);
			expect(result).toBe(undefined);
		});

		it('должна возвращать "—" для undefined', () => {
			const result = formatEntityCode(undefined as any);
			expect(result).toBe('—');
		});

		it('должна возвращать "—" для null', () => {
			const result = formatEntityCode(null as any);
			expect(result).toBe('—');
		});

		it('должна не форматировать, просто возвращать как есть', () => {
			const result = formatEntityCode(mockEntityWithSpaces);
			expect(result).toBe('  MOW  ');
		});

		it('должна возвращать пустую строку для пустых строк', () => {
			const result = formatEntityCode(mockEntityEmptyStrings);
			expect(result).toBe('');
		});

		it('должна работать со спец-символами в коде', () => {
			const result = formatEntityCode(mockEntitySpecialChars);
			expect(result).toBe('SFO-USA');
		});

		it('должна работать с очень длинным кодом', () => {
			const longEntity = {
				name: 'City',
				iataCode: 'VERYVERYLONGAIRPORTCODE'
			};
			const result = formatEntityCode(longEntity);
			expect(result).toBe('VERYVERYLONGAIRPORTCODE');
		});

		it('должна возвращать code даже если name присутствует', () => {
			const result = formatEntityCode(mockEntity);
			expect(result).toBe('MOW');
			expect(result).not.toBe('Москва');
		});

		it('должна работать с дополнительными свойствами', () => {
			const enrichedEntity = {
				name: 'Москва',
				iataCode: 'MOW',
				country: 'Россия'
			};
			const result = formatEntityCode(enrichedEntity);
			expect(result).toBe('MOW');
		});

		// --------- ГРАНИЧНЫЕ СЛУЧАИ ---------

		it('должна возвращать пробелы если они есть в code', () => {
			const result = formatEntityCode({ name: 'Москва', iataCode: '   ' });
			expect(result).toBe('   ');
		});

		it('должна возвращать пустую строку если code пуст', () => {
			const result = formatEntityCode({ name: 'Москва', iataCode: '' });
			expect(result).toBe('');
		});

		it('должна работать с числовыми кодами', () => {
			const numEntity = {
				name: 'City',
				iataCode: 123
			};
			const result = formatEntityCode(numEntity as any);
			expect(result).toBe(123);
		});
	});

	// ============================================
	// ИНТЕГРАЦИОННЫЕ ТЕСТЫ
	// ============================================

	describe('Интеграция всех функций', () => {
		it('все три функции должны работать с одной сущностью', () => {
			const formatted = formatEntity(mockEntity);
			const name = formatEntityName(mockEntity);
			const code = formatEntityCode(mockEntity);

			expect(formatted).toBe('Москва (MOW)');
			expect(name).toBe('Москва');
			expect(code).toBe('MOW');
			expect(formatted).toContain(name);
			expect(formatted).toContain(code);
		});

		it('функции должны согласованно работать с отсутствующими данными', () => {
			const entity: any = {};

			expect(formatEntity(entity)).toBe(undefined);
			expect(formatEntityName(entity)).toBe(undefined);
			expect(formatEntityCode(entity)).toBe(undefined);
		});

		it('функции должны согласованно работать с undefined', () => {
			expect(formatEntity(undefined as any)).toBe('—');
			expect(formatEntityName(undefined as any)).toBe('—');
			expect(formatEntityCode(undefined as any)).toBe('—');
		});

		it('сценарий: отображение в UI списка', () => {
			const entities = [mockEntity, mockEntityWithoutCode, mockEntityWithoutName];

			// Форматирование полной информации
			const fullFormat = entities.map((e) => formatEntity(e));
			expect(fullFormat).toEqual(['Москва (MOW)', 'Сингапур (undefined)', 'SIN']);

			// Форматирование только имен
			const namesOnly = entities.map((e) => formatEntityName(e));
			expect(namesOnly).toEqual(['Москва', 'Сингапур', 'SIN']);

			// Форматирование только кодов
			const codesOnly = entities.map((e) => formatEntityCode(e));
			expect(codesOnly).toEqual(['MOW', undefined, 'SIN']);
		});

		it('сценарий: поиск и фильтрация с форматированием', () => {
			const entities = [
				{ name: 'Москва', iataCode: 'MOW' },
				{ name: 'Минск', iataCode: 'MSQ' },
				{ name: 'Анталия', iataCode: 'GZT' }
			];

			// Фильтруем по коду
			const filtered = entities.filter((e) => formatEntityCode(e).includes('M'));
			expect(filtered.length).toBe(2);

			// Форматируем результаты
			const formatted = filtered.map((e) => formatEntity(e));
			expect(formatted).toEqual(['Москва (MOW)', 'Минск (MSQ)']);
		});

		it('сценарий: сортировка по форматированному имени', () => {
			const entities = [
				{ name: 'Зелёнки', iataCode: 'ZEL' },
				{ name: 'Анталия', iataCode: 'GZT' },
				{ name: 'Москва', iataCode: 'MOW' }
			];

			const sorted = [...entities].sort((a, b) =>
				formatEntityName(a).localeCompare(formatEntityName(b), 'ru')
			);

			expect(formatEntityName(sorted[0])).toBe('Анталия');
			expect(formatEntityName(sorted[1])).toBe('Зелёнки');
			expect(formatEntityName(sorted[2])).toBe('Москва');
		});

		it('сценарий: мультиязычное отображение', () => {
			const entity = {
				name: 'Moscow',
				iataCode: 'MOW'
			};

			expect(formatEntity(entity)).toBe('Moscow (MOW)');

			const entityRu = {
				name: 'Москва',
				iataCode: 'MOW'
			};

			expect(formatEntity(entityRu)).toBe('Москва (MOW)');
		});
	});

	// ============================================
	// ПРОИЗВОДИТЕЛЬНОСТЬ И ГРАНИЧНЫЕ СЛУЧАИ
	// ============================================

	describe('Производительность и устойчивость', () => {
		it('должны корректно работать с массивом из 1000 сущностей', () => {
			const largeArray = Array.from({ length: 1000 }, (_, i) => ({
				name: `City ${i}`,
				iataCode: `C${i}`
			}));

			const startTime = performance.now();
			const formatted = largeArray.map((e) => formatEntity(e));
			const endTime = performance.now();

			expect(formatted.length).toBe(1000);
			expect(formatted[0]).toBe('City 0 (C0)');
			expect(endTime - startTime).toBeLessThan(50); // Должно выполниться менее чем за 50ms
		});

		it('должны работать с Unicode символами', () => {
			const unicodeEntity = {
				name: '北京',
				iataCode: 'PEI'
			};
			const result = formatEntity(unicodeEntity);
			expect(result).toBe('北京 (PEI)');
		});

		it('должны работать с emoji', () => {
			const emojiEntity = {
				name: '🏙️ Moscow',
				iataCode: 'MOW'
			};
			const result = formatEntity(emojiEntity);
			expect(result).toBe('🏙️ Moscow (MOW)');
		});

		it('должны работать с очень длинными строками', () => {
			const longEntity = {
				name: 'A'.repeat(1000),
				iataCode: 'B'.repeat(100)
			};
			const result = formatEntity(longEntity);
			expect(result.length).toBe(1000 + 100 + 3); // name + code + " ()"
		});
	});
});
