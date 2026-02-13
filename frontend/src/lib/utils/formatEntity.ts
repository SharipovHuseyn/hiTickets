// frontend/src/lib/utils/formatEntity.ts

import type { EnrichedEntity } from '$lib/api/flights';

/**
 * Форматировать обогащённую сущность в строку вида "Название (CODE)"
 * Если название отсутствует, вернуть только код
 */
export function formatEntity(entity: EnrichedEntity | undefined): string {
	if (!entity) return '—';
	if (entity.name) {
		return `${entity.name} (${entity.iataCode})`;
	}
	return entity.iataCode;
}

/**
 * Форматировать только название (без кода)
 */
export function formatEntityName(entity: EnrichedEntity | undefined): string {
	if (!entity) return '—';
	return entity.name || entity.iataCode;
}

/**
 * Форматировать только код
 */
export function formatEntityCode(entity: EnrichedEntity | undefined): string {
	if (!entity) return '—';
	return entity.iataCode;
}
