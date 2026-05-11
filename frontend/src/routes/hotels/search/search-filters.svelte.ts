import type { HotelSearchCard } from '$lib/types/hotels';
import type { YandexHotelMapPoint } from '$lib/types/yandex-maps';
import {
	DISTANCE_LIMIT,
	type ActiveView,
	type FacetOption,
	type PolicyValue,
	type PropertyTypeValue,
	PRICE_LIMIT,
	PROPERTY_TYPE_DEFINITIONS,
	SORT_OPTIONS,
	VIEW_TABS,
	getAmenityLabel,
	getPolicyLabel,
	getPropertyTypeLabel,
	matchesPolicy,
	matchesView,
	resolvePropertyTypeValue
} from './search-filter-definitions';

interface SearchFiltersConfig {
	getResults: () => HotelSearchCard[];
	createHotelHref: (hid: number) => string;
}

type HotelMapPoint = YandexHotelMapPoint;

function uniqueSorted<T extends string | number>(values: T[], compare?: (a: T, b: T) => number): T[] {
	return [...new Set(values)].sort(compare);
}

export function createHotelSearchFilters(config: SearchFiltersConfig) {
	let activeStars = $state<number[]>([]);
	let activeAmenities = $state<string[]>([]);
	let activePropertyTypes = $state<PropertyTypeValue[]>([]);
	let activePolicies = $state<PolicyValue[]>([]);
	let priceMin = $state(0);
	let priceMax = $state(PRICE_LIMIT);
	let distanceMax = $state(DISTANCE_LIMIT);
	let nearMetro = $state(false);
	let sortLabel = $state(SORT_OPTIONS[0].label);
	let activeView = $state<ActiveView>('all');

	const selectedSortOption = $derived(
		SORT_OPTIONS.find((option) => option.label === sortLabel) ?? SORT_OPTIONS[0]
	);

	function matchesCommonFilters(
		card: HotelSearchCard,
		excludedFacet?: 'propertyType' | 'amenity' | 'policy' | 'star'
	): boolean {
		if (excludedFacet !== 'amenity' && activeAmenities.length > 0) {
			const hotelAmenities = card.hotel?.amenities ?? [];
			if (!activeAmenities.every((code) => hotelAmenities.some((amenity) => amenity.code === code))) {
				return false;
			}
		}

		if (excludedFacet !== 'star' && activeStars.length > 0) {
			const stars = card.hotel?.starRating ?? 0;
			if (!activeStars.includes(stars)) {
				return false;
			}
		}

		if (priceMin > 0 || priceMax < PRICE_LIMIT) {
			const price = card.rate.price;
			if (price !== null && (price < priceMin || price > priceMax)) {
				return false;
			}
		}

		if (excludedFacet !== 'propertyType' && activePropertyTypes.length > 0) {
			const propertyType = resolvePropertyTypeValue(card.hotel?.kind);
			if (!propertyType || !activePropertyTypes.includes(propertyType)) {
				return false;
			}
		}

		if (excludedFacet !== 'policy' && activePolicies.length > 0) {
			if (!activePolicies.every((policy) => matchesPolicy(card, policy))) {
				return false;
			}
		}

		return matchesView(card, activeView);
	}

	function sortResults(results: HotelSearchCard[]): HotelSearchCard[] {
		return [...results].sort((a, b) => {
			const field = selectedSortOption.field;
			const aVal =
				field === 'price'
					? a.rate.price
					: field === 'rating'
						? a.reviews.averageRating
						: (a.hotel?.starRating ?? null);
			const bVal =
				field === 'price'
					? b.rate.price
					: field === 'rating'
						? b.reviews.averageRating
						: (b.hotel?.starRating ?? null);

			if (aVal === null && bVal === null) return 0;
			if (aVal === null) return 1;
			if (bVal === null) return -1;

			const diff = aVal - bVal;
			return selectedSortOption.order === 'asc' ? diff : -diff;
		});
	}

	const displayResults = $derived.by(() => sortResults(config.getResults().filter((card) => matchesCommonFilters(card))));

	const propertyTypeOptions = $derived.by(() => {
		const baseResults = config.getResults().filter((card) => matchesCommonFilters(card, 'propertyType'));
		return PROPERTY_TYPE_DEFINITIONS.map((definition) => ({
			value: definition.value,
			label: definition.label,
			count: baseResults.filter(
				(card) => resolvePropertyTypeValue(card.hotel?.kind) === definition.value
			).length
		})).filter((option) => option.count > 0 || activePropertyTypes.includes(option.value));
	});

	const amenityOptions = $derived.by(() => {
		const baseResults = config.getResults().filter((card) => matchesCommonFilters(card, 'amenity'));
		const amenityMap = new Map<string, string>();

		for (const card of baseResults) {
			for (const amenity of card.hotel?.amenities ?? []) {
				amenityMap.set(amenity.code, getAmenityLabel(amenity));
			}
		}

		const selectedAmenityCodes = activeAmenities.filter((code) => !amenityMap.has(code));
		for (const code of selectedAmenityCodes) {
			amenityMap.set(code, code);
		}

		return [...amenityMap.entries()]
			.map(([value, label]) => ({
				value,
				label,
				count: baseResults.filter((card) =>
					(card.hotel?.amenities ?? []).some((amenity) => amenity.code === value)
				).length
			}))
			.filter((option) => option.count > 0 || activeAmenities.includes(option.value))
			.sort((a, b) => a.label.localeCompare(b.label, 'ru'));
	});

	const policyOptions = $derived.by(() => {
		const baseResults = config.getResults().filter((card) => matchesCommonFilters(card, 'policy'));
		return ['breakfast_included', 'free_cancellation', 'pay_at_property']
			.map((value) => ({
				value: value as PolicyValue,
				label: getPolicyLabel(value as PolicyValue),
				count: baseResults.filter((card) => matchesPolicy(card, value as PolicyValue)).length
			}))
			.filter((option) => option.count > 0 || activePolicies.includes(option.value));
	});

	const starOptions = $derived.by(() => {
		const baseResults = config.getResults().filter((card) => matchesCommonFilters(card, 'star'));
		const starValues = uniqueSorted(
			baseResults.map((card) => card.hotel?.starRating ?? 0),
			(a, b) => b - a
		);
		for (const star of activeStars) {
			if (!starValues.includes(star)) {
				starValues.push(star);
			}
		}

		return uniqueSorted(starValues, (a, b) => b - a).map((value) => ({
			value,
			label: value === 0 ? 'или без звёзд' : `${value} ★`,
			count: baseResults.filter((card) => (card.hotel?.starRating ?? 0) === value).length
		}));
	});

	const activeFiltersCount = $derived(
		activeStars.length +
			activePolicies.length +
			activeAmenities.length +
			activePropertyTypes.length +
			(nearMetro ? 1 : 0) +
			(priceMin > 0 || priceMax < PRICE_LIMIT ? 1 : 0) +
			(distanceMax < DISTANCE_LIMIT ? 1 : 0)
	);

	const activeFilterChips = $derived.by(() => [
		...activePropertyTypes.map((value) => ({ key: `property:${value}`, label: getPropertyTypeLabel(value), onRemove: () => togglePropertyType(value) })),
		...(nearMetro ? [{ key: 'metro', label: 'Рядом с метро', onRemove: () => setNearMetro(false) }] : []),
		...(distanceMax < DISTANCE_LIMIT
			? [{ key: 'distance', label: `До ${distanceMax} км от центра`, onRemove: () => setDistanceMax(DISTANCE_LIMIT) }]
			: []),
		...(priceMin > 0 || priceMax < PRICE_LIMIT
			? [{ key: 'price', label: `${priceMin > 0 ? `${priceMin.toLocaleString('ru-RU')} - ` : ''}${priceMax.toLocaleString('ru-RU')} ₽`, onRemove: () => setPriceRange(0, PRICE_LIMIT) }]
			: []),
		...activeStars.map((value) => ({ key: `star:${value}`, label: `${value} ★`, onRemove: () => toggleStar(value) })),
		...activePolicies.map((value) => ({ key: `policy:${value}`, label: getPolicyLabel(value), onRemove: () => togglePolicy(value) })),
		...activeAmenities.map((value) => ({
			key: `amenity:${value}`,
			label: amenityOptions.find((option) => option.value === value)?.label ?? value,
			onRemove: () => toggleAmenity(value)
		}))
	]);

	const mapPoints = $derived.by(() =>
		displayResults
			.map((card): HotelMapPoint | null => {
				const latitude = card.hotel?.latitude;
				const longitude = card.hotel?.longitude;

				if (
					typeof latitude !== 'number' ||
					Number.isNaN(latitude) ||
					typeof longitude !== 'number' ||
					Number.isNaN(longitude)
				) {
					return null;
				}

				return {
					id: card.hid,
					name: card.hotel?.name ?? 'Отель',
					address: card.hotel?.address ?? null,
					imageUrl: card.hotel?.images?.[0] ?? card.hotel?.primaryPhoto ?? '/country-placeholder.png',
					starsText: '★'.repeat(Math.max(card.hotel?.starRating ?? 0, 0)),
					href: config.createHotelHref(card.hid),
					coordinates: [latitude, longitude]
				};
			})
			.filter((point): point is HotelMapPoint => point !== null)
	);

	function toggleStar(star: number) {
		activeStars = activeStars.includes(star)
			? activeStars.filter((value) => value !== star)
			: [...activeStars, star];
	}

	function togglePolicy(policy: PolicyValue) {
		activePolicies = activePolicies.includes(policy)
			? activePolicies.filter((value) => value !== policy)
			: [...activePolicies, policy];
	}

	function toggleAmenity(amenity: string) {
		activeAmenities = activeAmenities.includes(amenity)
			? activeAmenities.filter((value) => value !== amenity)
			: [...activeAmenities, amenity];
	}

	function togglePropertyType(type: PropertyTypeValue) {
		activePropertyTypes = activePropertyTypes.includes(type)
			? activePropertyTypes.filter((value) => value !== type)
			: [...activePropertyTypes, type];
	}

	function setNearMetro(value: boolean) {
		nearMetro = value;
	}

	function setPriceRange(min: number, max: number) {
		priceMin = min;
		priceMax = max;
	}

	function setDistanceMax(max: number) {
		distanceMax = max;
	}

	function setActiveView(view: ActiveView) {
		activeView = view;
	}

	function setSortLabel(value: string) {
		sortLabel = value;
	}

	function clearFilters() {
		activeStars = [];
		activePolicies = [];
		activeAmenities = [];
		activePropertyTypes = [];
		nearMetro = false;
		priceMin = 0;
		priceMax = PRICE_LIMIT;
		distanceMax = DISTANCE_LIMIT;
		activeView = 'all';
	}

	return {
		get activeStars() {
			return activeStars;
		},
		get activeAmenities() {
			return activeAmenities;
		},
		get activePropertyTypes() {
			return activePropertyTypes;
		},
		get activePolicies() {
			return activePolicies;
		},
		get priceMin() {
			return priceMin;
		},
		get priceMax() {
			return priceMax;
		},
		get distanceMax() {
			return distanceMax;
		},
		get nearMetro() {
			return nearMetro;
		},
		get sortLabel() {
			return sortLabel;
		},
		get activeView() {
			return activeView;
		},
		get sortLabels() {
			return SORT_OPTIONS.map((option) => option.label);
		},
		get viewTabs() {
			return VIEW_TABS;
		},
		get displayResults() {
			return displayResults;
		},
		get propertyTypeOptions(): FacetOption<PropertyTypeValue>[] {
			return propertyTypeOptions;
		},
		get amenityOptions(): FacetOption<string>[] {
			return amenityOptions;
		},
		get policyOptions(): FacetOption<PolicyValue>[] {
			return policyOptions;
		},
		get starOptions(): FacetOption<number>[] {
			return starOptions;
		},
		get activeFiltersCount() {
			return activeFiltersCount;
		},
		get activeFilterChips() {
			return activeFilterChips;
		},
		get mapPoints() {
			return mapPoints;
		},
		toggleStar,
		togglePolicy,
		toggleAmenity,
		togglePropertyType,
		setNearMetro,
		setPriceRange,
		setDistanceMax,
		setActiveView,
		setSortLabel,
		clearFilters
	};
}
