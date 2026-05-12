<script lang="ts">
import { afterNavigate, goto } from '$app/navigation';
import { page } from '$app/state';
import { SeoHead } from '$lib/components/seo';
import type { SchemaWithPlacement } from '$lib/types/seo';
import HotelSearchResultCard from '$lib/components/Hotels/HotelSearchResultCard.svelte';
	import HotelSearchFilters from '$lib/components/Hotels/HotelSearchFilters.svelte';
	import HotelDestinationCard from '$lib/components/Hotels/HotelDestinationCard.svelte';
	import HotelsNavigationBlock from '$lib/components/Hotels/HotelsNavigationBlock.svelte';
	import HotelsAutocomplete from '$lib/components/Hotels/HotelsAutocomplete.svelte';
	import HotelsDatePicker from '$lib/components/Hotels/HotelsDatePicker.svelte';
	import YandexHotelsMap from '$lib/components/maps/YandexHotelsMap.svelte';
	import ScrollRow from '$lib/components/ScrollRow.svelte';
	import * as Section from '$lib/components/Section';
	import { hotelDestinationCards, hotelNavigationData } from '$lib/placeholder.data';
	import { cn } from '$lib/utils.js';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { clickOutside } from '$lib/utils/clickOutside';
	import { fly } from 'svelte/transition';
	import { createHotelSearchStore } from '$lib/stores/hotel-search.svelte';
	import type { HotelSearchRequest } from '$lib/types/hotels';
import type { Pathname } from '$app/types';
import { resolve } from '$app/paths';
import {
	buildBreadcrumbSchema,
	buildHotelItemListSchema,
	buildSearchResultsPageSchema
} from '$lib/utils/schema-builders';
import { createHotelSearchFilters } from './search-filters.svelte';
	import type { PolicyValue, PropertyTypeValue } from './search-filter-definitions';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	// ── Server data ──
	let { data } = $props();
	type SearchParams = typeof data.searchParams;
	const sp = $derived(data.searchParams);

	const INITIAL_PAGE_SIZE = 30;
	const hotelsSearchPath = '/hotels/search' as Pathname;
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Отели', path: '/hotels' },
				{ name: 'Поиск отелей' }
			],
			page.url.origin,
			data.locale || 'ru'
		)
	);
	const hotelItemListSchema = $derived(
		data.seoResults?.hotels?.length
			? buildHotelItemListSchema(
					data.seoResults.hotels,
					'Результаты поиска отелей',
					page.url.origin,
					data.locale || 'ru',
					data.seoResults.total
				)
			: null
	);
	const searchResultsPageSchema = $derived(
		buildSearchResultsPageSchema(
			{
				name: 'Результаты поиска отелей',
				url: page.url.href,
				description: data.pageData?.meta?.description || 'Поиск и бронирование отелей',
				breadcrumb: breadcrumbSchema,
				mainEntity: hotelItemListSchema ?? undefined
			},
			data.locale || 'ru'
		)
	);
	const seoSchemas = $derived.by((): SchemaWithPlacement[] => {
		const schemas: SchemaWithPlacement[] = [{ schema: breadcrumbSchema }];

		if (hotelItemListSchema) {
			schemas.push({ schema: hotelItemListSchema });
		}

		schemas.push({ schema: searchResultsPageSchema });

		return schemas;
	});

	function selectionIdFromSearchParams(searchParams: SearchParams): string {
		return searchParams.kind === 'hotel'
			? String(searchParams.hid ?? '')
			: String(searchParams.regionId ?? '');
	}

	function parseSelectionId(value: string): number | null {
		const parsed = Number.parseInt(value, 10);
		return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
	}

	// ── Store ──
	const store = createHotelSearchStore();
	const initialSearchParams = page.data.searchParams;

	// ── Search form state ──
	let cityName = $state(initialSearchParams.city || '');
	let selectionId = $state(selectionIdFromSearchParams(initialSearchParams));
	let kind = $state<'hotel' | 'region' | ''>(initialSearchParams.kind || 'region');
	let checkin = $state(initialSearchParams.checkin || '');
	let checkout = $state(initialSearchParams.checkout || '');
	let adults = $state(initialSearchParams.adults);
	let children = $state(initialSearchParams.children);
	let lastExecutedSearchKey = $state('');
	let selectedId = $derived(parseSelectionId(selectionId));
	let regionId = $derived(kind === 'region' ? selectedId : null);
	let hid = $derived(kind === 'hotel' ? selectedId : null);

	// Guests dropdown
	let showGuestsDropdown = $state(false);
	const guestsLabel = $derived.by(() => {
		const parts: string[] = [];
		if (adults > 0) parts.push(`${adults} взрослых`);
		if (children > 0) parts.push(`${children} ${children === 1 ? 'ребёнок' : 'ребёнка'}`);
		return parts.length > 0 ? parts.join(', ') : 'Гости';
	});

	const filters = createHotelSearchFilters({
		getResults: () => store.results,
		createHotelHref: (hotelId) => hotelHref(hotelId)
	});

	// Overlay state
	let showFilters = $state(false);
	let showMap = $state(false);
	let mobileSortOpen = $state(false);
	let desktopSortOpen = $state(false);

	// Lock body scroll when overlays open
	$effect(() => {
		if (showFilters || showMap) {
			document.body.style.overflow = 'hidden';
		} else {
			document.body.style.overflow = '';
		}
		return () => {
			document.body.style.overflow = '';
		};
	});

	const activeStars = $derived(filters.activeStars);
	const activePolicies = $derived(filters.activePolicies);
	const activeAmenities = $derived(filters.activeAmenities);
	const activePropertyTypes = $derived(filters.activePropertyTypes);
	const propertyTypeOptions = $derived(filters.propertyTypeOptions);
	const amenityOptions = $derived(filters.amenityOptions);
	const policyOptions = $derived(filters.policyOptions);
	const starOptions = $derived(filters.starOptions);
	const nearMetro = $derived(filters.nearMetro);
	const priceMin = $derived(filters.priceMin);
	const priceMax = $derived(filters.priceMax);
	const distanceMax = $derived(filters.distanceMax);
	const activeView = $derived(filters.activeView);
	const viewTabs = $derived(filters.viewTabs);
	const sortLabel = $derived(filters.sortLabel);
	const sortLabels = $derived(filters.sortLabels);
	const displayResults = $derived(filters.displayResults);
	const mapPoints = $derived(filters.mapPoints);
	const activeFiltersCount = $derived(filters.activeFiltersCount);
	const activeFilterChips = $derived(filters.activeFilterChips);

	// ── Pagination ──
	const PAGE_SIZE = INITIAL_PAGE_SIZE;
	let visibleCount = $state(PAGE_SIZE);

	function resetPagination() {
		visibleCount = PAGE_SIZE;
	}

	// Active filters count for badge
	function toggleStar(star: number) {
		filters.toggleStar(star);
		resetPagination();
	}

	function isPolicyValue(value: string): value is PolicyValue {
		return (
			value === 'breakfast_included' || value === 'free_cancellation' || value === 'pay_at_property'
		);
	}

	function isPropertyTypeValue(value: string): value is PropertyTypeValue {
		return (
			value === 'hostel' ||
			value === 'hotel' ||
			value === 'apartment' ||
			value === 'guesthouse' ||
			value === 'sanatorium' ||
			value === 'resort'
		);
	}

	function togglePolicy(policy: string) {
		if (!isPolicyValue(policy)) return;
		filters.togglePolicy(policy);
		resetPagination();
	}

	function toggleAmenity(amenity: string) {
		filters.toggleAmenity(amenity);
		resetPagination();
	}

	function togglePropertyType(type: string) {
		if (!isPropertyTypeValue(type)) return;
		filters.togglePropertyType(type);
		resetPagination();
	}

	function setNearMetro(value: boolean) {
		filters.setNearMetro(value);
		resetPagination();
	}

	function setPriceRange(min: number, max: number) {
		filters.setPriceRange(min, max);
		resetPagination();
	}

	function setDistanceMax(max: number) {
		filters.setDistanceMax(max);
		resetPagination();
	}

	function setActiveView(view: (typeof viewTabs)[number]['id']) {
		filters.setActiveView(view);
		resetPagination();
	}

	function setSortLabel(label: string) {
		filters.setSortLabel(label);
		resetPagination();
	}

	function clearFilters() {
		filters.clearFilters();
		resetPagination();
	}

	function applySearchParams(searchParams: SearchParams) {
		cityName = searchParams.city || '';
		kind = searchParams.kind || 'region';
		selectionId = selectionIdFromSearchParams(searchParams);
		checkin = searchParams.checkin || '';
		checkout = searchParams.checkout || '';
		adults = searchParams.adults;
		children = searchParams.children;
	}

	function buildSearchPayload(params: {
		city: string;
		kind: 'hotel' | 'region' | '';
		regionId: number | null;
		hid: number | null;
		checkin: string;
		checkout: string;
		adults: number;
		children: number;
		currency: string;
	}): { key: string; url: string; request: HotelSearchRequest } | null {
		if (!params.checkin || !params.checkout) return null;
		if (params.kind === 'hotel' && !params.hid) return null;
		if (params.kind !== 'hotel' && !params.regionId) return null;

		const normalizedKind = params.kind === 'hotel' ? 'hotel' : 'region';
		const searchParams = new SvelteURLSearchParams({
			city: params.city,
			kind: normalizedKind,
			checkin: params.checkin,
			checkout: params.checkout,
			adults: String(params.adults),
			children: String(params.children)
		});

		const request: HotelSearchRequest = {
			checkin: params.checkin,
			checkout: params.checkout,
			guests: [
				{
					adults: params.adults,
					children: params.children > 0 ? Array(params.children).fill(7) : undefined
				}
			],
			currency: params.currency
		};

		if (normalizedKind === 'hotel' && params.hid) {
			searchParams.set('hid', String(params.hid));
			request.hid = params.hid;
		} else if (params.regionId) {
			searchParams.set('regionId', String(params.regionId));
			request.regionId = params.regionId;
		}

		return {
			key: searchParams.toString(),
			url: `${resolve('/hotels/search')}?${searchParams.toString()}`,
			request
		};
	}

	async function runSearch(payload: { key: string; request: HotelSearchRequest }, force = false) {
		if (!force && lastExecutedSearchKey === payload.key) return;

		lastExecutedSearchKey = payload.key;
		clearFilters();
		await store.search(payload.request);
	}

	async function handleSearch(force = false) {
		const payload = buildSearchPayload({
			city: cityName,
			kind,
			regionId,
			hid,
			checkin,
			checkout,
			adults,
			children,
			currency: sp.currency
		});

		if (!payload) return;

		if (page.url.searchParams.toString() === payload.key) {
			await runSearch(payload, force);
			return;
		}

		await goto(payload.url, { replaceState: false, keepFocus: true });
	}

	function handleDestinationSelect(selection: {
		name: string;
		code: string;
		countryName: string;
		kind: 'hotel' | 'region';
	}) {
		cityName = selection.name;
		kind = selection.kind;
		selectionId = selection.code;
	}

	afterNavigate(() => {
		applySearchParams(page.data.searchParams);
	});

	// Re-run searches on initial load and client-side navigation using the canonical request key.
	$effect(() => {
		const payload = buildSearchPayload({
			city: sp.city,
			kind: sp.kind,
			regionId: sp.regionId,
			hid: sp.hid,
			checkin: sp.checkin,
			checkout: sp.checkout,
			adults: sp.adults,
			children: sp.children,
			currency: sp.currency
		});

		if (!payload) return;

		void runSearch(payload);
	});

	/** Build hotel detail href from hid */
	function hotelHref(hid: number): Pathname {
		return `/hotels/${hid}` as Pathname;
	}
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Поиск отелей',
		description: data.pageData?.meta?.description || 'Поиск и бронирование отелей',
		robots: data.pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.locale || 'ru'}
	schemas={seoSchemas}
/>

<!-- Поисковая форма (синяя шапка) -->
<div class="rounded-b-[25px] bg-accent-blue">
	<div class="w-full px-4 pb-4 tablet:px-5 desktop:px-8">
		<div class="flex flex-col gap-2 tablet:flex-row tablet:items-end">
			<!-- Направление (HotelsAutocomplete) -->
			<div class="relative flex-1">
				<HotelsAutocomplete
					bind:value={cityName}
					bind:cityCode={selectionId}
					bind:kind
					placeholder="Куда хотите поехать?"
					onselect={handleDestinationSelect}
					className="h-12 desktop:h-16.25"
				/>
			</div>

			<!-- Даты -->
			<HotelsDatePicker
				bind:checkIn={checkin}
				bind:checkOut={checkout}
				className="tablet:w-70 tablet:shrink-0 desktop:w-94 h-12 desktop:h-16.25"
			/>

			<!-- Гости -->
			<div
				class="relative tablet:w-45 tablet:shrink-0 desktop:w-60.25"
				use:clickOutside={() => {
					showGuestsDropdown = false;
				}}
			>
				<button
					type="button"
					onclick={() => (showGuestsDropdown = !showGuestsDropdown)}
					class="flex h-12 w-full items-center justify-between rounded-[9px] bg-white px-4 text-[14px] text-base-text-color desktop:h-16.25 desktop:text-[16px]"
				>
					<span class="truncate text-sm tablet:text-base">{guestsLabel}</span>
					<IconChevronRight
						class={cn(
							'ml-1 size-4 shrink-0 text-accent-blue transition-transform',
							showGuestsDropdown && 'rotate-90'
						)}
					/>
				</button>
				{#if showGuestsDropdown}
					<div
						class="absolute top-[calc(100%+4px)] left-0 z-30 w-56 rounded-[9px] border border-gray-200 bg-white p-3 shadow-lg"
					>
						<div class="flex items-center justify-between py-2">
							<span class="text-13 text-base-text-color">Взрослые</span>
							<div class="flex items-center gap-2">
								<button
									type="button"
									onclick={() => (adults = Math.max(1, adults - 1))}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
									>−</button
								>
								<span class="w-4 text-center text-[14px]">{adults}</span>
								<button
									type="button"
									onclick={() => (adults = adults + 1)}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
									>+</button
								>
							</div>
						</div>
						<div class="flex items-center justify-between py-2">
							<span class="text-13 text-base-text-color">Дети</span>
							<div class="flex items-center gap-2">
								<button
									type="button"
									onclick={() => (children = Math.max(0, children - 1))}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
									>−</button
								>
								<span class="w-4 text-center text-[14px]">{children}</span>
								<button
									type="button"
									onclick={() => (children = children + 1)}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
									>+</button
								>
							</div>
						</div>
					</div>
				{/if}
			</div>

			<!-- Кнопка поиска -->
			<button
				onclick={() => void handleSearch(true)}
				disabled={!(kind === 'hotel' ? hid : regionId) || !checkin || !checkout || store.isLoading}
				class="h-12 shrink-0 cursor-pointer rounded-[9px] bg-[#FF7931] transition-colors hover:bg-[#e86a20] active:bg-[#d45e18] disabled:cursor-not-allowed disabled:opacity-60 tablet:w-[120px] desktop:h-[65px] desktop:w-[243px] desktop:text-[16px]"
			>
				{#if store.isLoading}
					<span class="px-6 font-medium text-white text-sm tablet:text-base">Поиск...</span>
				{:else}
					<span class="px-6 font-medium text-white text-sm tablet:text-base">Найти</span>
				{/if}
			</button>
		</div>
	</div>
</div>

<!-- Основной контент -->
<main class="w-full px-4 py-5 tablet:px-5 desktop:px-8">
	<!-- Тулбар: Фильтры + Карты (мобильный / планшет) -->
	<div class="mb-3 flex items-center gap-3 desktop:hidden">
		<button
			type="button"
			onclick={() => (showFilters = true)}
			class="flex h-[51px] flex-1 items-center justify-center gap-1.25 rounded-[13px] bg-white px-4.5 text-[14px] text-[#1D1D1B]"
		>
			<svg width="22" height="22" viewBox="0 0 22 22" fill="none">
				<path
					d="M2 5.5H20M5 11H17M8 16.5H14"
					stroke="#1A63FF"
					stroke-width="1.5"
					stroke-linecap="round"
				/>
			</svg>
			<span class="text-sm tablet:text-xl">Фильтры</span>
			{#if activeFiltersCount > 0}
				<span
					class="flex size-5 items-center justify-center rounded-full bg-accent-blue text-[11px] text-white"
					>{activeFiltersCount}</span
				>
			{/if}
		</button>
		<button
			type="button"
			onclick={() => (showMap = true)}
			class="flex h-[51px] flex-1 items-center justify-center gap-1.25 rounded-[13px] bg-white px-[18px] text-[14px] text-[#1D1D1B]"
		>
			<svg width="22" height="22" viewBox="0 0 22 22" fill="none">
				<path
					d="M11 2C7.13 2 4 5.13 4 9c0 5.25 7 11 7 11s7-5.75 7-11c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"
					fill="#1A63FF"
				/>
			</svg>
			<span class="text-sm tablet:text-xl">Карты</span>
		</button>
	</div>

	<!-- Карта: полноэкранный оверлей (мобильный/tablet) -->
	{#if showMap}
		<div
			class="fixed inset-0 z-50 flex flex-col desktop:hidden"
			transition:fly={{ y: '100%', duration: 300 }}
		>
			<!-- Тулбар над картой -->
			<div class="flex shrink-0 items-center gap-2 bg-white px-4 py-3 shadow-[0_1px_0_#E6E7E8]">
				<div class="flex h-10 flex-1 items-center gap-2 rounded-[9px] bg-[#F4F4F4] px-3">
					<svg
						class="size-4 shrink-0 text-gray-400"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
					>
						<circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" stroke-linecap="round" />
					</svg>
					<input
						type="text"
						placeholder="Введите местоположение"
						class="w-full border-none bg-transparent text-[14px] text-base-text-color placeholder:text-gray-400 focus:outline-none"
					/>
				</div>
				<button
					type="button"
					onclick={() => {
						showMap = false;
						showFilters = true;
					}}
					class="flex h-10 items-center gap-2 rounded-[9px] border border-gray-200 bg-white px-3 text-[14px] font-medium text-base-text-color"
				>
					<svg width="16" height="12" viewBox="0 0 18 14" fill="none">
						<path
							d="M0 1.5H18M3 7H15M6 12.5H12"
							stroke="#1A63FF"
							stroke-width="1.5"
							stroke-linecap="round"
						/>
					</svg>
					<span class="text-sm tablet:text-xl">Фильтры</span>
				</button>
				<button
					type="button"
					aria-label="Закрыть карту"
					onclick={() => (showMap = false)}
					class="flex size-10 shrink-0 items-center justify-center rounded-[9px] border border-gray-200 bg-white text-[#1D1D1B]"
				>
					<svg width="16" height="16" viewBox="0 0 20 20" fill="none">
						<path
							d="M15 5L5 15M5 5l10 10"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
						/>
					</svg>
				</button>
			</div>
			<YandexHotelsMap points={mapPoints} enabled={showMap} className="flex-1" />
		</div>
	{/if}

	<!-- Фильтры: полноэкранный оверлей (мобильный/tablet) -->
	{#if showFilters}
		<div
			class="fixed inset-0 z-50 flex flex-col bg-[#F2F3F5] desktop:hidden"
			transition:fly={{ y: '100%', duration: 300 }}
		>
			<!-- Шапка оверлея -->
			<div
				class="flex shrink-0 items-center justify-between bg-white px-5 py-4 shadow-[0_1px_0_#E6E7E8]"
			>
				<div class="flex items-center gap-2">
					<svg width="18" height="14" viewBox="0 0 18 14" fill="none">
						<path
							d="M0 1.5H18M3 7H15M6 12.5H12"
							stroke="#1A63FF"
							stroke-width="1.5"
							stroke-linecap="round"
						/>
					</svg>
					<span class="text-[16px] font-semibold text-accent-blue">Фильтр</span>
				</div>
				<button
					type="button"
					aria-label="Закрыть фильтр"
					onclick={() => (showFilters = false)}
					class="flex size-8 items-center justify-center text-[#1D1D1B]"
				>
					<svg width="20" height="20" viewBox="0 0 20 20" fill="none">
						<path
							d="M15 5L5 15M5 5l10 10"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
						/>
					</svg>
				</button>
			</div>
			<!-- Скроллируемый контент -->
			<div class="flex-1 overflow-y-auto px-4 py-4">
				<HotelSearchFilters
					{activeStars}
					{activePolicies}
					{activeAmenities}
					{activePropertyTypes}
					{propertyTypeOptions}
					{amenityOptions}
					{policyOptions}
					{starOptions}
					{nearMetro}
					{priceMin}
					{priceMax}
					{distanceMax}
					sortBy={sortLabel}
					sortOptions={sortLabels}
					onStarToggle={toggleStar}
					onPolicyToggle={togglePolicy}
					onAmenityToggle={toggleAmenity}
					onPropertyTypeToggle={togglePropertyType}
					onMetroToggle={() => setNearMetro(!nearMetro)}
					onPriceChange={setPriceRange}
					onDistanceChange={setDistanceMax}
					onSortChange={setSortLabel}
					onClearAll={clearFilters}
					showSort
				/>
			</div>
			<!-- Кнопка применения -->
			<div class="shrink-0 bg-white px-4 pt-3 pb-6 shadow-[0_-1px_0_#E6E7E8]">
				<button
					type="button"
					onclick={() => (showFilters = false)}
					class="flex h-12 w-full items-center justify-center rounded-xl bg-accent-blue text-[15px] font-medium text-white"
				>
					Показать {displayResults.length} вариантов
				</button>
			</div>
		</div>
	{/if}

	<div class="flex gap-5">
		<!-- Sidebar: фильтры (только desktop) -->
		<aside class="hidden desktop:block desktop:w-[302px] desktop:shrink-0">
			<div
				class="rounded-[13px] border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-section-bg"
			>
				<HotelSearchFilters
					{activeStars}
					{activePolicies}
					{activeAmenities}
					{activePropertyTypes}
					{propertyTypeOptions}
					{amenityOptions}
					{policyOptions}
					{starOptions}
					{nearMetro}
					{priceMin}
					{priceMax}
					{distanceMax}
					sortBy={sortLabel}
					sortOptions={sortLabels}
					onStarToggle={toggleStar}
					onPolicyToggle={togglePolicy}
					onAmenityToggle={toggleAmenity}
					onPropertyTypeToggle={togglePropertyType}
					onMetroToggle={() => setNearMetro(!nearMetro)}
					onPriceChange={setPriceRange}
					onDistanceChange={setDistanceMax}
					onSortChange={setSortLabel}
					onClearAll={clearFilters}
				/>
			</div>
		</aside>

		<!-- Центральная колонка: результаты -->
		<div class="flex min-w-0 flex-1 flex-col gap-3 desktop:w-[673px] desktop:flex-none">
			<!-- Переключатель вида: Все / Отели / Апартаменты -->
			<!-- Mobile: сегментированный слайдер -->
			<div class="relative h-12.75 w-full rounded-[13px] bg-white tablet:hidden">
				{#each viewTabs as tab, index (tab.id)}
					<button
						type="button"
						onclick={() => setActiveView(tab.id)}
						style={`width: calc(100% / 3); left: calc(100% / 3 * ${index})`}
						class={cn(
							'absolute top-0 h-full rounded-[13px] px-4.5 text-[14px] leading-[110%] transition-colors',
							activeView === tab.id
								? 'border border-[#B0CDFF] bg-[#E2EBFF] text-accent-blue'
								: 'bg-white text-[#1D1D1B]'
						)}
					>
						{tab.label}
					</button>
				{/each}
			</div>
			<!-- Desktop: боксы -->
			<div class="hidden gap-3 tablet:flex">
				{#each viewTabs as tab (tab.id)}
					<button
						type="button"
						onclick={() => setActiveView(tab.id)}
						class={cn(
							'flex h-[61px] flex-1 items-center justify-center rounded-[13px] text-[20px] leading-[110%] transition-colors',
							activeView === tab.id
								? 'border border-[#B0CDFF] bg-[#E2EBFF] text-accent-blue'
								: 'bg-white text-[#1D1D1B] hover:bg-gray-50'
						)}
					>
						{tab.label}
					</button>
				{/each}
			</div>

			<!-- Активные чипы фильтров -->
			{#if activeFilterChips.length > 0}
				<div class="flex flex-wrap gap-2.75">
					{#each activeFilterChips as chip (chip.key)}
						<button
							type="button"
							onclick={chip.onRemove}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-4.5 text-[16px] leading-[140%] text-white"
						>
							{chip.label}
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none"
								><path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/></svg
							>
						</button>
					{/each}
					<button
						type="button"
						onclick={clearFilters}
						class="flex h-10 items-center gap-1.25 rounded-[50px] bg-white px-4.5 text-[16px] leading-[140%] text-[#1D1D1B]"
					>
						<svg
							width="18"
							height="18"
							viewBox="0 0 18 18"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								d="M2.25 4.5h13.5M7.5 4.5V3h3v1.5M14.25 4.5l-.75 10.5H4.5L3.75 4.5"
								stroke="#1A63FF"
								stroke-width="1.4"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
							<path
								d="M7.5 8.25v4.5M10.5 8.25v4.5"
								stroke="#1A63FF"
								stroke-width="1.4"
								stroke-linecap="round"
							/>
						</svg>
						Сбросить всё
					</button>
				</div>
			{/if}

			<!-- Счётчик + сортировка: Mobile -->
			<div class="flex flex-col gap-2 tablet:hidden">
				<div
					class="flex h-10 w-fit items-center rounded-[50px] bg-[rgba(255,255,255,0.6)] px-[19px]"
				>
					<span class="text-13 leading-[120%] font-medium text-[#1D1D1B]">
						{#if store.isLoading}
							Поиск...
						{:else if store.status === 'success'}
							{displayResults.length} доступных вариантов
						{:else}
							Введите параметры поиска
						{/if}
					</span>
				</div>
				{#if store.status === 'success'}
					<div class="relative w-fit" use:clickOutside={() => (mobileSortOpen = false)}>
						<button
							type="button"
							onclick={() => (mobileSortOpen = !mobileSortOpen)}
							class="flex h-10 items-center gap-2 rounded-[50px] bg-white pr-3 pl-4 text-13 leading-[140%] text-[#1D1D1B]"
						>
							<span>{sortLabel}</span>
							<svg
								class="shrink-0 transition-transform {mobileSortOpen ? 'rotate-180' : ''}"
								width="12"
								height="8"
								viewBox="0 0 12 8"
								fill="none"
							>
								<path
									d="M1 1.5L6 6.5L11 1.5"
									stroke="#1A63FF"
									stroke-width="1.5"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</button>
						{#if mobileSortOpen}
							<div
								class="absolute top-[calc(100%+4px)] left-0 z-20 min-w-45 overflow-hidden rounded-[13px] bg-white shadow-lg"
							>
								{#each sortLabels as option (option)}
									<button
										type="button"
										onclick={() => {
											setSortLabel(option);
											mobileSortOpen = false;
										}}
										class="flex h-11.5 w-full items-center px-5 text-[15px] hover:bg-[#F4F4F4] {option ===
										sortLabel
											? 'font-medium text-accent-blue'
											: 'text-[#1D1D1B]'}"
									>
										{option}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</div>
			<!-- Tablet+: в ряд -->
			<div class="relative hidden h-10 items-center tablet:flex">
				<span
					class="flex h-full items-center rounded-[50px] bg-white/60 px-5 text-[16px] leading-[140%] font-medium text-[#1D1D1B]"
				>
					{#if store.isLoading}
						Поиск...
					{:else if store.status === 'success'}
						{displayResults.length} доступных вариантов{cityName ? ` в ${cityName}` : ''}
					{:else}
						Введите параметры поиска
					{/if}
				</span>
				{#if store.status === 'success'}
					<div class="absolute right-0" use:clickOutside={() => (desktopSortOpen = false)}>
						<button
							type="button"
							onclick={() => (desktopSortOpen = !desktopSortOpen)}
							class="flex h-10 items-center gap-2 rounded-[50px] bg-white pr-3 pl-4 text-[16px] leading-[140%] text-[#1D1D1B]"
						>
							<span>{sortLabel}</span>
							<svg
								class="shrink-0 transition-transform {desktopSortOpen ? 'rotate-180' : ''}"
								width="12"
								height="8"
								viewBox="0 0 12 8"
								fill="none"
							>
								<path
									d="M1 1.5L6 6.5L11 1.5"
									stroke="#1A63FF"
									stroke-width="1.5"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>
							</svg>
						</button>
						{#if desktopSortOpen}
							<div
								class="absolute top-[calc(100%+4px)] right-0 z-20 min-w-[180px] overflow-hidden rounded-[13px] bg-white shadow-lg"
							>
								{#each sortLabels as option (option)}
									<button
										type="button"
										onclick={() => {
											setSortLabel(option);
											desktopSortOpen = false;
										}}
										class="flex h-[46px] w-full items-center px-5 text-[15px] hover:bg-[#F4F4F4] {option ===
										sortLabel
											? 'font-medium text-accent-blue'
											: 'text-[#1D1D1B]'}"
									>
										{option}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</div>

			<!-- ── Loading state ── -->
			{#if store.isLoading}
				<div class="flex flex-col gap-3">
					{#each Array(3) as _, i (i)}
						<div class="animate-pulse rounded-[13px] bg-white p-4">
							<div class="flex gap-4">
								<div class="h-[200px] w-[270px] shrink-0 rounded-[15px] bg-gray-200"></div>
								<div class="flex flex-1 flex-col gap-3">
									<div class="h-5 w-3/4 rounded bg-gray-200"></div>
									<div class="h-4 w-1/2 rounded bg-gray-200"></div>
									<div class="mt-auto h-10 w-full rounded-[9px] bg-gray-200"></div>
								</div>
							</div>
						</div>
					{/each}
				</div>

				<!-- ── Error state ── -->
			{:else if store.hasError}
				<div
					class="flex flex-col items-center justify-center rounded-[13px] bg-section-bg py-16 text-center"
				>
					<svg width="48" height="48" viewBox="0 0 24 24" fill="none" class="mb-4 text-red-500">
						<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="1.5" />
						<path
							d="M12 7v6M12 16v.01"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
						/>
					</svg>
					<p class="text-[16px] font-medium text-base-text-color">Ошибка поиска</p>
					<p class="mt-2 max-w-sm text-[14px] text-gray-500">{store.error}</p>
					<button
						type="button"
						onclick={() => void handleSearch(true)}
						class="mt-4 rounded-[9px] border border-accent-blue px-5 py-2 text-[14px] font-medium text-accent-blue hover:bg-selected-blue"
					>
						Попробовать снова
					</button>
				</div>

				<!-- ── Empty state (search returned 0 results) ── -->
			{:else if store.isEmpty}
				<div
					class="flex flex-col items-center justify-center rounded-[13px] bg-section-bg py-16 text-center"
				>
					<p class="text-[16px] font-medium text-base-text-color">Ничего не найдено</p>
					<p class="mt-2 text-[14px] text-gray-500">
						По вашему запросу не найдено отелей. Попробуйте изменить параметры поиска.
					</p>
				</div>

				<!-- ── Empty after filters ── -->
			{:else if store.status === 'success' && displayResults.length === 0}
				<div
					class="flex flex-col items-center justify-center rounded-[13px] bg-section-bg py-16 text-center"
				>
					<p class="text-[16px] font-medium text-base-text-color">Ничего не найдено</p>
					<p class="mt-2 text-[14px] text-gray-500">Попробуйте изменить фильтры</p>
					<button
						type="button"
						onclick={clearFilters}
						class="mt-4 rounded-[9px] border border-accent-blue px-5 py-2 text-[14px] font-medium text-accent-blue hover:bg-selected-blue"
					>
						Сбросить фильтры
					</button>
				</div>

				<!-- ── Results list ── -->
			{:else if store.status === 'success' && displayResults.length > 0}
				<div class="flex flex-col gap-3">
					{#each displayResults.slice(0, visibleCount) as card (card.hid)}
						<HotelSearchResultCard {card} href={hotelHref(card.hid)} />
					{/each}
				</div>
				{#if visibleCount < displayResults.length}
					<button
						type="button"
						onclick={() => (visibleCount += PAGE_SIZE)}
						class="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-[14px] font-medium text-[#1D1D1B] hover:bg-gray-50"
					>
						Показать ещё
						<svg width="24" height="24" viewBox="0 0 24 24" fill="none">
							<path
								d="M8.5 10L12 13.5L15.5 10"
								stroke="#1A63FF"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					</button>
				{/if}

				<!-- ── Idle state: no search performed yet ── -->
			{:else}
				<div
					class="flex flex-col items-center justify-center rounded-[13px] bg-section-bg py-16 text-center"
				>
					<p class="text-[16px] font-medium text-base-text-color">Найдите отель</p>
					<p class="mt-2 text-[14px] text-gray-500">
						Укажите город, даты заезда и выезда, чтобы начать поиск
					</p>
				</div>
			{/if}
		</div>

		<!-- Правая колонка: карта (только desktop) -->
		<div class="hidden min-w-0 flex-1 desktop:block">
			<YandexHotelsMap points={mapPoints} desktopOnly className="h-[500px] rounded-[13px]" />
		</div>
	</div>
</main>

<!-- Популярные направления -->
<div class="mt-10 w-full px-4 tablet:px-5 desktop:px-8">
	<Section.Root aria-labelledby="title-popular-search">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-popular-search">Популярные направления</h2>
			<p>Вдохновитесь для следующего путешествия</p>
		</div>
		<ScrollRow>
			{#each hotelDestinationCards as card (card.href)}
				<HotelDestinationCard
					name={card.name}
					href={hotelsSearchPath}
					imgSrc={card.img}
					className="h-[280px] w-[220px] shrink-0"
				/>
			{/each}
		</ScrollRow>
	</Section.Root>
</div>

<!-- Навигационный блок -->
<div class="mt-10 w-full px-4 pb-12 tablet:px-5 desktop:px-8">
	<Section.Root>
		<HotelsNavigationBlock
			sections={hotelNavigationData.map((section) => ({
				title: section.title,
				twoColumns: section.twoColumns,
				items: section.items.map((item) => ({
					title: item.title,
					url: hotelsSearchPath
				}))
			}))}
		/>
	</Section.Root>
</div>
