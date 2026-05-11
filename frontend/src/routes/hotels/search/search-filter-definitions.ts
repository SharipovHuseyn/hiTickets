import type { HotelRate, HotelSearchCard, ResolvedAmenity } from '$lib/types/hotels';

export type ActiveView = 'all' | 'hotels' | 'apartments';

export interface FacetOption<T extends string | number> {
	value: T;
	label: string;
	count: number;
}

export type PropertyTypeValue =
	| 'hostel'
	| 'hotel'
	| 'apartment'
	| 'guesthouse'
	| 'sanatorium'
	| 'resort';

export type PolicyValue = 'breakfast_included' | 'free_cancellation' | 'pay_at_property';

export const PRICE_LIMIT = 50000;
export const DISTANCE_LIMIT = 30;

export const SORT_OPTIONS = [
	{ label: 'По цене ↑', field: 'price' as const, order: 'asc' as const },
	{ label: 'По цене ↓', field: 'price' as const, order: 'desc' as const },
	{ label: 'По рейтингу', field: 'rating' as const, order: 'desc' as const },
	{ label: 'По звёздам', field: 'stars' as const, order: 'desc' as const }
];

export const VIEW_TABS: Array<{ id: ActiveView; label: string }> = [
	{ id: 'all', label: 'Все' },
	{ id: 'hotels', label: 'Отели' },
	{ id: 'apartments', label: 'Апартаменты' }
];

export const PROPERTY_TYPE_DEFINITIONS: Array<{
	value: PropertyTypeValue;
	label: string;
	kinds: string[];
}> = [
	{ value: 'hostel', label: 'Хостелы, жилые помещения', kinds: ['hostel'] },
	{ value: 'hotel', label: 'Отели, меблированные комнаты', kinds: ['hotel'] },
	{ value: 'apartment', label: 'Апартаменты, квартиры', kinds: ['apartment', 'apartments'] },
	{ value: 'guesthouse', label: 'Гостевые дома', kinds: ['guesthouse', 'guest_house', 'guest-house'] },
	{ value: 'sanatorium', label: 'Санатории', kinds: ['sanatorium'] },
	{ value: 'resort', label: 'Курортные отели', kinds: ['resort'] }
];

export const POLICY_DEFINITIONS: Array<{ value: PolicyValue; label: string }> = [
	{ value: 'breakfast_included', label: 'Завтрак включён' },
	{ value: 'free_cancellation', label: 'Бесплатная отмена' },
	{ value: 'pay_at_property', label: 'Оплата на месте' }
];

export function normalizeHotelKind(value: string | null | undefined): string {
	return value?.trim().toLowerCase() ?? '';
}

export function resolvePropertyTypeValue(kind: string | null | undefined): PropertyTypeValue | null {
	const normalizedKind = normalizeHotelKind(kind);
	const definition = PROPERTY_TYPE_DEFINITIONS.find((item) => item.kinds.includes(normalizedKind));
	return definition?.value ?? null;
}

export function getPropertyTypeLabel(value: PropertyTypeValue): string {
	return PROPERTY_TYPE_DEFINITIONS.find((item) => item.value === value)?.label ?? value;
}

export function getPolicyLabel(value: PolicyValue): string {
	return POLICY_DEFINITIONS.find((item) => item.value === value)?.label ?? value;
}

export function getAmenityLabel(amenity: Pick<ResolvedAmenity, 'label' | 'code'>): string {
	return amenity.label?.trim() || amenity.code;
}

export function matchesView(card: HotelSearchCard, view: ActiveView): boolean {
	const propertyType = resolvePropertyTypeValue(card.hotel?.kind);

	if (view === 'hotels') {
		return propertyType !== 'apartment';
	}

	if (view === 'apartments') {
		return propertyType === 'apartment';
	}

	return true;
}

export function hasBreakfastIncluded(rate: HotelRate): boolean {
	return rate.meal === 'breakfast' || rate.meal === 'half' || rate.meal === 'full' || rate.meal === 'all';
}

export function matchesPolicy(card: HotelSearchCard, policy: PolicyValue): boolean {
	switch (policy) {
		case 'breakfast_included':
			return hasBreakfastIncluded(card.rate);
		case 'free_cancellation':
			return card.rate.freeCancellation === true;
		case 'pay_at_property':
			return card.rate.paymentType === 'at_property';
	}
	}

export function getSortLabels(): string[] {
	return SORT_OPTIONS.map((option) => option.label);
}
