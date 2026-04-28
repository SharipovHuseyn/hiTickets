<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { PUBLIC_YANDEX_MAP_KEY } from '$env/static/public';
	import { goto } from '$app/navigation';
	import HotelSearchResultCard from '$lib/components/Hotels/HotelSearchResultCard.svelte';
	import HotelSearchFilters from '$lib/components/Hotels/HotelSearchFilters.svelte';
	import HotelDestinationCard from '$lib/components/Hotels/HotelDestinationCard.svelte';
	import HotelsNavigationBlock from '$lib/components/Hotels/HotelsNavigationBlock.svelte';
	import HotelsAutocomplete from '$lib/components/Hotels/HotelsAutocomplete.svelte';
	import ScrollRow from '$lib/components/ScrollRow.svelte';
	import * as Section from '$lib/components/Section';
	import DateInput from '$lib/components/SearchForm/DateInput.svelte';
	import { hotelDestinationCards, hotelNavigationData } from '$lib/placeholder.data';
	import { cn } from '$lib/utils.js';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { clickOutside } from '$lib/utils/clickOutside';
	import { onMount } from 'svelte';
	import { fly } from 'svelte/transition';
	import { createHotelSearchStore } from '$lib/stores/hotel-search.svelte';
	import type { HotelSearchRequest } from '$lib/types/hotels';
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';

	type MapCoordinates = [number, number];
	type MapBounds = [MapCoordinates, MapCoordinates];

	interface HotelMapPoint {
		id: number;
		name: string;
		address: string | null;
		imageUrl: string;
		starsText: string;
		href: string;
		coordinates: MapCoordinates;
	}

	interface YandexPlacemark {
		geometry: {
			getCoordinates: () => MapCoordinates;
		};
	}

	interface YandexClusterer {
		add: (objects: YandexPlacemark[] | YandexPlacemark) => void;
		removeAll: () => void;
		getBounds: () => MapBounds | null;
	}

	interface YandexGeoObjectCollection {
		add: (object: YandexClusterer | YandexPlacemark) => void;
	}

	interface YandexMapInstance {
		geoObjects: YandexGeoObjectCollection;
		setBounds: (bounds: MapBounds, options?: Record<string, unknown>) => void;
		setCenter: (center: MapCoordinates, zoom?: number) => void;
		container: {
			fitToViewport: () => void;
		};
		destroy: () => void;
	}

	interface YandexMapsNamespace {
		ready: (callback: () => void) => void;
		Map: new (
			container: HTMLElement | string,
			state: { center: MapCoordinates; zoom: number },
			options?: Record<string, unknown>
		) => YandexMapInstance;
		Clusterer: new (options?: Record<string, unknown>) => YandexClusterer;
		Placemark: new (
			coordinates: MapCoordinates,
			properties?: Record<string, unknown>,
			options?: Record<string, unknown>
		) => YandexPlacemark;
		templateLayoutFactory: {
			createClass: (template: string) => unknown;
		};
	}

	interface MapViewInstance {
		map: YandexMapInstance;
		clusterer: YandexClusterer;
	}

	const DEFAULT_MAP_CENTER: MapCoordinates = [55.751244, 37.618423];
	const DEFAULT_MAP_ZOOM = 10;
	const SINGLE_RESULT_ZOOM = 14;
	const MAP_SYNC_OPTIONS = { checkZoomRange: true, zoomMargin: 32 };
	const INITIAL_PAGE_SIZE = 30;
	const MAP_BALLOON_TEMPLATE = `
		<div style="position:relative;width:369px;height:129px;background:#FFFFFF;border-radius:13px;overflow:hidden;box-shadow:0 12px 28px rgba(16,24,40,0.16);font-family:inherit;">
			<a href="{{ properties.href }}" style="display:grid;grid-template-columns:148px 1fr;width:100%;height:100%;text-decoration:none;">
				<div style="width:148px;height:129px;background:#515151;overflow:hidden;border-radius:13px 0 0 13px;">
					<img src="{{ properties.imageUrl }}" alt="{{ properties.name }}" style="display:block;width:148px;height:129px;object-fit:cover;" />
				</div>
				<div style="display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:15px 15px 15px 15px;min-width:0;">
					<div style="max-width:191px;font-size:18px;line-height:1.12;font-weight:600;color:#1D1D1B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
						{{ properties.name }}
					</div>
					{% if properties.starsText %}
						<div style="font-size:15px;line-height:1;color:#E27618;letter-spacing:1px;">{{ properties.starsText }}</div>
					{% endif %}
					{% if properties.address %}
						<div style="max-width:191px;font-size:14px;line-height:1.35;color:#989898;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;">
							{{ properties.address }}
						</div>
					{% endif %}
				</div>
			</a>
		</div>
	`;

	function getYandexMapsGlobal(): YandexMapsNamespace | undefined {
		return (window as Window & { ymaps?: YandexMapsNamespace }).ymaps;
	}

	// Sort options mapping to store sort fields
	const SORT_OPTIONS = [
		{ label: 'По цене ↑', field: 'price' as const, order: 'asc' as const },
		{ label: 'По цене ↓', field: 'price' as const, order: 'desc' as const },
		{ label: 'По рейтингу', field: 'rating' as const, order: 'desc' as const },
		{ label: 'По звёздам', field: 'stars' as const, order: 'desc' as const }
	];
	const sortLabels = SORT_OPTIONS.map((o) => o.label);

	// ── Server data ──
	let { data } = $props();
	const sp = $derived(data.searchParams);

	// ── Store ──
	const store = createHotelSearchStore();

	// ── Search form state ──
	let cityName = $state(data.searchParams.city || '');
	let cityCode = $state(data.searchParams.cityCode || '');
	let kind = $state<'hotel' | 'region' | ''>(data.searchParams.kind || 'region');
	let checkin = $state(data.searchParams.checkin || '');
	let checkout = $state(data.searchParams.checkout || '');
	let adults = $state(data.searchParams.adults);
	let children = $state(data.searchParams.children);

	// Guests dropdown
	let showGuestsDropdown = $state(false);
	const guestsLabel = $derived.by(() => {
		const parts: string[] = [];
		if (adults > 0) parts.push(`${adults} взрослых`);
		if (children > 0) parts.push(`${children} ${children === 1 ? 'ребёнок' : 'ребёнка'}`);
		return parts.length > 0 ? parts.join(', ') : 'Гости';
	});

	// ── Client-side filters (local state, synced to store) ──
	let activeStars = $state<number[]>([]);
	let activeAmenities = $state<string[]>([]);
	let activePropertyTypes = $state<string[]>([]);
	let priceMin = $state(0);
	let priceMax = $state(50000);
	let distanceMax = $state(30);
	let nearMetro = $state(false);
	// Policies are not available in API results — kept for UI consistency but no-op
	let activePolicies = $state<string[]>([]);

	// Sort state
	let sortLabel = $state(sortLabels[0]);

	// View tabs
	const viewTabs = [
		{ id: 'all', label: 'Все' },
		{ id: 'hotels', label: 'Отели' },
		{ id: 'apartments', label: 'Апартаменты' }
	] as const;
	type ActiveView = (typeof viewTabs)[number]['id'];
	let activeView = $state<ActiveView>('all');

	// Overlay state
	let showFilters = $state(false);
	let showMap = $state(false);
	let mobileSortOpen = $state(false);
	let desktopSortOpen = $state(false);
	let mapApiReady = $state(false);
	let mapLoadError = $state<string | null>(null);
	let desktopMapContainer = $state<HTMLDivElement | null>(null);
	let mobileMapContainer = $state<HTMLDivElement | null>(null);
	let desktopMap = $state<MapViewInstance | null>(null);
	let mobileMap = $state<MapViewInstance | null>(null);
	let yandexMaps: YandexMapsNamespace | null = null;
	let placemarkBalloonLayout: unknown = null;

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

	// ── Sync local filter state → store ──
	$effect(() => {
		store.filterByAmenities(activeAmenities);
	});

	$effect(() => {
		store.filterByStars(activeStars);
	});

	$effect(() => {
		store.filterByPriceRange(priceMin, priceMax);
	});

	$effect(() => {
		// Map UI property type labels → API kind values
		const kindMap: Record<string, string> = {
			'Отели, меблированные комнаты': 'Hotel',
			'Апартаменты, квартиры': 'Apartments',
			'Хостелы, жилые помещения': 'Hostel',
			Гостевые: 'GuestHouse',
			Санатории: 'Sanatorium',
			'Курортные отели': 'Resort'
		};
		const kinds = activePropertyTypes.map((t) => kindMap[t]).filter(Boolean);
		store.filterByKind(kinds);
	});

	$effect(() => {
		const opt = SORT_OPTIONS.find((o) => o.label === sortLabel);
		if (opt) {
			store.sortBy(opt.field, opt.order);
		}
	});

	// ── View tab filter (applied on top of store.visibleResults) ──
	const displayResults = $derived.by(() => {
		let results = store.visibleResults;

		// View tab filter
		if (activeView === 'hotels') {
			results = results.filter((c) => {
				const kind = c.hotel?.kind?.toLowerCase() ?? '';
				return !kind.includes('apart') && !kind.includes('квартир');
			});
		} else if (activeView === 'apartments') {
			results = results.filter((c) => {
				const kind = c.hotel?.kind?.toLowerCase() ?? '';
				return kind.includes('apart') || kind.includes('квартир');
			});
		}

		return results;
	});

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
					imageUrl:
						card.hotel?.images?.[0] ??
						card.hotel?.primaryPhoto ??
						'/country-placeholder.png',
					starsText: '★'.repeat(Math.max(card.hotel?.starRating ?? 0, 0)),
					href: resolve(hotelHref(card.hid) as any),
					coordinates: [latitude, longitude]
				};
			})
			.filter((point): point is HotelMapPoint => point !== null)
	);

	// ── Pagination ──
	const PAGE_SIZE = INITIAL_PAGE_SIZE;
	let visibleCount = $state(PAGE_SIZE);

	function resetPagination() {
		visibleCount = PAGE_SIZE;
	}

	// Active filters count for badge
	const activeFiltersCount = $derived(
		activeStars.length +
			activePolicies.length +
			activeAmenities.length +
			activePropertyTypes.length +
			(nearMetro ? 1 : 0) +
			(priceMin > 0 || priceMax < 50000 ? 1 : 0) +
			(distanceMax < 30 ? 1 : 0)
	);

	// ── Filter toggle functions ──
	function toggleStar(star: number) {
		activeStars = activeStars.includes(star)
			? activeStars.filter((s) => s !== star)
			: [...activeStars, star];
		resetPagination();
	}

	function togglePolicy(policy: string) {
		activePolicies = activePolicies.includes(policy)
			? activePolicies.filter((p) => p !== policy)
			: [...activePolicies, policy];
		resetPagination();
	}

	function toggleAmenity(amenity: string) {
		activeAmenities = activeAmenities.includes(amenity)
			? activeAmenities.filter((a) => a !== amenity)
			: [...activeAmenities, amenity];
		resetPagination();
	}

	function togglePropertyType(type: string) {
		activePropertyTypes = activePropertyTypes.includes(type)
			? activePropertyTypes.filter((t) => t !== type)
			: [...activePropertyTypes, type];
		resetPagination();
	}

	function setNearMetro(value: boolean) {
		nearMetro = value;
		resetPagination();
	}

	function setPriceRange(min: number, max: number) {
		priceMin = min;
		priceMax = max;
		resetPagination();
	}

	function setDistanceMax(max: number) {
		distanceMax = max;
		resetPagination();
	}

	function setActiveView(view: ActiveView) {
		activeView = view;
		resetPagination();
	}

	function clearAll() {
		activeStars = [];
		activePolicies = [];
		activeAmenities = [];
		activePropertyTypes = [];
		nearMetro = false;
		priceMin = 0;
		priceMax = 50000;
		distanceMax = 30;
		activeView = 'all';
		resetPagination();
	}

	function waitForYandexMaps(timeoutMs = 15000): Promise<YandexMapsNamespace> {
		if (!browser) {
			return Promise.reject(new Error('Yandex Maps can only load in the browser'));
		}

		return new Promise((resolvePromise, reject) => {
			const startedAt = Date.now();

			const resolveIfReady = () => {
				const maps = getYandexMapsGlobal();

				if (!maps) {
					if (Date.now() - startedAt >= timeoutMs) {
						reject(new Error('Yandex Maps API did not finish loading'));
						return;
					}

					window.setTimeout(resolveIfReady, 100);
					return;
				}

				maps.ready(() => resolvePromise(maps));
			};

			resolveIfReady();
		});
	}

	function createMapInstance(container: HTMLDivElement): MapViewInstance | null {
		if (!yandexMaps) return null;

		const map = new yandexMaps.Map(container, {
			center: mapPoints[0]?.coordinates ?? DEFAULT_MAP_CENTER,
			zoom: mapPoints.length > 0 ? SINGLE_RESULT_ZOOM : DEFAULT_MAP_ZOOM
		});
		const clusterer = new yandexMaps.Clusterer({
			gridSize: 64,
			minClusterSize: 2,
			groupByCoordinates: false,
			hasBalloon: false,
			clusterDisableClickZoom: false,
			useMapMargin: true,
			zoomMargin: 32,
			preset: 'islands#invertedBlueClusterIcons'
		});

		map.geoObjects.add(clusterer);

		return { map, clusterer };
	}

	function syncMapMarkers(view: MapViewInstance | null) {
		if (!view || !yandexMaps) return;

		view.clusterer.removeAll();

		if (mapPoints.length === 0) {
			view.map.setCenter(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
			return;
		}

		const placemarks = mapPoints.map(
			(point) =>
				new yandexMaps!.Placemark(
					point.coordinates,
					{
						hintContent: point.name,
						name: point.name,
						address: point.address,
						imageUrl: point.imageUrl,
						starsText: point.starsText,
						href: point.href
					},
					{
						preset: 'islands#blueDotIcon',
						hideIconOnBalloonOpen: false,
						balloonShadow: false,
						balloonPanelMaxMapArea: Infinity,
						balloonMaxWidth: 369,
						balloonContentLayout: placemarkBalloonLayout,
						balloonPanelContentLayout: placemarkBalloonLayout
					}
				)
		);

		view.clusterer.add(placemarks);

		if (mapPoints.length === 1) {
			view.map.setCenter(mapPoints[0].coordinates, SINGLE_RESULT_ZOOM);
			return;
		}

		const bounds = view.clusterer.getBounds();
		if (bounds) {
			view.map.setBounds(bounds, MAP_SYNC_OPTIONS);
		}
	}

	function fitMapToViewport(view: MapViewInstance | null) {
		if (!view) return;
		window.requestAnimationFrame(() => {
			view.map.container.fitToViewport();
		});
	}

	$effect(() => {
		if (!mapApiReady || !desktopMapContainer) return;

		if (!desktopMap) {
			desktopMap = createMapInstance(desktopMapContainer);
		}

		syncMapMarkers(desktopMap);
		fitMapToViewport(desktopMap);
	});

	$effect(() => {
		if (!mapApiReady || !showMap || !mobileMapContainer) return;

		if (!mobileMap) {
			mobileMap = createMapInstance(mobileMapContainer);
		}

		syncMapMarkers(mobileMap);
		fitMapToViewport(mobileMap);
	});

	onMount(() => {
		if (!PUBLIC_YANDEX_MAP_KEY) {
			mapLoadError = 'Не задан PUBLIC_YANDEX_MAP_KEY';
			return;
		}

		let disposed = false;

		void waitForYandexMaps()
			.then((maps) => {
				if (disposed) return;

				yandexMaps = maps;
				placemarkBalloonLayout = maps.templateLayoutFactory.createClass(MAP_BALLOON_TEMPLATE);
				mapApiReady = true;
				mapLoadError = null;
			})
			.catch((error) => {
				if (disposed) return;

				mapLoadError = error instanceof Error ? error.message : 'Не удалось загрузить карту';
			});

		return () => {
			disposed = true;
			desktopMap?.map.destroy();
			mobileMap?.map.destroy();
			desktopMap = null;
			mobileMap = null;
		};
	});

	// ── Search ──
	async function handleSearch() {
		if (!cityCode || !checkin || !checkout) return;

		// Update URL without full reload
		const params = new URLSearchParams({
			city: cityName,
			cityCode,
			kind: kind || 'region',
			checkin,
			checkout,
			adults: String(adults),
			children: String(children)
		});
		await goto(resolve(`/hotels/search?${params}`), { replaceState: false, keepFocus: true });

		// Build API request based on selection kind
		const request: HotelSearchRequest = {
			checkin,
			checkout,
			guests: [{ adults, children: children > 0 ? Array(children).fill(7) : undefined }],
			currency: sp.currency
		};

		// Hotel search by hid vs region search by regionId
		if (kind === 'hotel') {
			const hid = parseInt(cityCode, 10);
			if (!isNaN(hid)) {
				request.hid = hid;
			}
		} else {
			const regionId = parseInt(cityCode, 10);
			if (!isNaN(regionId)) {
				request.regionId = regionId;
			}
		}

		// Add amenity filter to API request if set
		if (activeAmenities.length > 0) {
			request.amenities = activeAmenities;
		}

		clearAll();
		await store.search(request);
	}

	// ── Auto-search on mount if params complete ──
	$effect(() => {
		if (sp.cityCode && sp.checkin && sp.checkout && store.status === 'idle') {
			handleSearch();
		}
	});

	/** Build hotel detail href from hid */
	function hotelHref(hid: number): Pathname {
		return `/hotels/${hid}` as Pathname;
	}
</script>

<svelte:head>
	{#if PUBLIC_YANDEX_MAP_KEY}
		<script
			src={`https://api-maps.yandex.ru/2.1/?apikey=${PUBLIC_YANDEX_MAP_KEY}&lang=ru_RU`}
			type="text/javascript"
		></script>
	{/if}
</svelte:head>

<!-- Поисковая форма (синяя шапка) -->
<div class="rounded-b-[25px] bg-accent-blue">
	<div class="w-full px-4 pb-4 tablet:px-5 desktop:px-8">
		<div class="flex flex-col gap-2 tablet:flex-row tablet:items-end">
			<!-- Направление (HotelsAutocomplete) -->
			<div class="relative flex-1">
				<HotelsAutocomplete
					bind:value={cityName}
					bind:cityCode
					bind:kind
					placeholder="Куда хотите поехать?"
					onselect={() => {}}
					className="h-12 desktop:h-[65px]"
				/>
			</div>

			<!-- Даты -->
			<div
				class="flex h-12 overflow-hidden rounded-[9px] bg-white tablet:w-[280px] tablet:shrink-0 desktop:h-[65px] desktop:w-[376px]"
			>
				<DateInput
					bind:value={checkin}
					placeholder="Заезд"
					name="check-in"
					showClose={!!checkin}
					className="rounded-l-[9px] border-r border-gray-100"
				/>
				<DateInput
					bind:value={checkout}
					placeholder="Выезд"
					name="check-out"
					showClose={!!checkout}
					className="rounded-r-[9px] border-l border-gray-100"
				/>
			</div>

			<!-- Гости -->
			<div
				class="relative tablet:w-[180px] tablet:shrink-0 desktop:w-[241px]"
				use:clickOutside={() => {
					showGuestsDropdown = false;
				}}
			>
				<button
					type="button"
					onclick={() => (showGuestsDropdown = !showGuestsDropdown)}
					class="flex h-12 w-full items-center justify-between rounded-[9px] bg-white px-4 text-[14px] text-base-text-color desktop:h-[65px] desktop:text-[16px]"
				>
					<span class="truncate">{guestsLabel}</span>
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
				onclick={handleSearch}
				disabled={!cityCode || !checkin || !checkout || store.isLoading}
				class="h-12 shrink-0 cursor-pointer rounded-[9px] bg-[#FF7931] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[#e86a20] active:bg-[#d45e18] disabled:cursor-not-allowed disabled:opacity-60 tablet:w-[120px] desktop:h-[65px] desktop:w-[243px] desktop:text-[16px]"
			>
				{#if store.isLoading}
					Поиск...
				{:else}
					Найти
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
			class="flex h-[51px] flex-1 items-center justify-center gap-[5px] rounded-[13px] bg-white px-[18px] text-[14px] text-[#1D1D1B]"
		>
			<svg width="22" height="22" viewBox="0 0 22 22" fill="none">
				<path
					d="M2 5.5H20M5 11H17M8 16.5H14"
					stroke="#1A63FF"
					stroke-width="1.5"
					stroke-linecap="round"
				/>
			</svg>
			Фильтры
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
			class="flex h-[51px] flex-1 items-center justify-center gap-[5px] rounded-[13px] bg-white px-[18px] text-[14px] text-[#1D1D1B]"
		>
			<svg width="22" height="22" viewBox="0 0 22 22" fill="none">
				<path
					d="M11 2C7.13 2 4 5.13 4 9c0 5.25 7 11 7 11s7-5.75 7-11c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"
					fill="#1A63FF"
				/>
			</svg>
			Карты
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
					Фильтры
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
			<!-- Плейсхолдер карты -->
			<div class="relative flex-1 overflow-hidden bg-gray-200 dark:bg-gray-700">
				<div bind:this={mobileMapContainer} class="h-full w-full"></div>
				{#if !PUBLIC_YANDEX_MAP_KEY}
					<div class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90">
						<span class="px-4 text-center text-[14px] text-gray-500">Карта недоступна: не задан публичный API-ключ Yandex Maps</span>
					</div>
				{:else if mapLoadError}
					<div class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90">
						<span class="px-4 text-center text-[14px] text-gray-500">{mapLoadError}</span>
					</div>
				{:else if !mapApiReady}
					<div class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90">
						<span class="text-[14px] text-gray-400">Загрузка карты...</span>
					</div>
				{/if}
			</div>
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
					{nearMetro}
					{priceMin}
					{priceMax}
					{distanceMax}
					onStarToggle={toggleStar}
					onPolicyToggle={togglePolicy}
					onAmenityToggle={toggleAmenity}
					onPropertyTypeToggle={togglePropertyType}
					onMetroToggle={() => setNearMetro(!nearMetro)}
					onPriceChange={setPriceRange}
					onDistanceChange={setDistanceMax}
					onClearAll={clearAll}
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
					{nearMetro}
					{priceMin}
					{priceMax}
					{distanceMax}
					onStarToggle={toggleStar}
					onPolicyToggle={togglePolicy}
					onAmenityToggle={toggleAmenity}
					onPropertyTypeToggle={togglePropertyType}
					onMetroToggle={() => setNearMetro(!nearMetro)}
					onPriceChange={setPriceRange}
					onDistanceChange={setDistanceMax}
					onClearAll={clearAll}
				/>
			</div>
		</aside>

		<!-- Центральная колонка: результаты -->
		<div class="flex min-w-0 flex-1 flex-col gap-3 desktop:w-[673px] desktop:flex-none">
			<!-- Переключатель вида: Все / Отели / Апартаменты -->
			<!-- Mobile: сегментированный слайдер -->
			<div class="relative h-[51px] w-full rounded-[13px] bg-white desktop:hidden">
				{#each viewTabs as tab, index (tab.id)}
					<button
						type="button"
						onclick={() => setActiveView(tab.id)}
						style={`width: calc(100% / 3); left: calc(100% / 3 * ${index})`}
						class={cn(
							'absolute top-0 h-full rounded-[13px] px-[18px] text-[14px] leading-[110%] transition-colors',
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
			<div class="hidden gap-3 desktop:flex">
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
			{#if activeStars.length > 0 || activePolicies.length > 0 || activeAmenities.length > 0 || activePropertyTypes.length > 0 || nearMetro || distanceMax < 30 || priceMax < 50000 || priceMin > 0}
				<div class="flex flex-wrap gap-[11px]">
					<!-- Типы жилья -->
					{#each activePropertyTypes as type (type)}
						<button
							type="button"
							onclick={() => togglePropertyType(type)}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							{type}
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
					<!-- Метро -->
					{#if nearMetro}
						<button
							type="button"
							onclick={() => (nearMetro = false)}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							Рядом с метро
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none"
								><path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/></svg
							>
						</button>
					{/if}
					<!-- Расстояние -->
					{#if distanceMax < 30}
						<button
							type="button"
							onclick={() => (distanceMax = 30)}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							До {distanceMax} км от центра
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none"
								><path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/></svg
							>
						</button>
					{/if}
					<!-- Цена -->
					{#if priceMin > 0 || priceMax < 50000}
						<button
							type="button"
							onclick={() => {
								priceMin = 0;
								priceMax = 50000;
							}}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							{priceMin > 0
								? `${priceMin.toLocaleString('ru-RU')} – `
								: ''}{priceMax.toLocaleString('ru-RU')} ₽
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none"
								><path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/></svg
							>
						</button>
					{/if}
					{#each activeStars as star (star)}
						<button
							type="button"
							onclick={() => toggleStar(star)}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							{star} ★
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none">
								<path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/>
							</svg>
						</button>
					{/each}
					{#each activePolicies as policy (policy)}
						<button
							type="button"
							onclick={() => togglePolicy(policy)}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							{policy}
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none">
								<path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/>
							</svg>
						</button>
					{/each}
					{#each activeAmenities as amenity (amenity)}
						<button
							type="button"
							onclick={() => toggleAmenity(amenity)}
							class="flex h-10 items-center gap-1.5 rounded-[50px] bg-accent-blue px-[18px] text-[16px] leading-[140%] text-white"
						>
							{amenity}
							<svg width="18" height="18" viewBox="0 0 18 18" fill="none">
								<path
									d="M13 5L5 13M5 5l8 8"
									stroke="white"
									stroke-width="1.5"
									stroke-linecap="round"
								/>
							</svg>
						</button>
					{/each}
					<button
						type="button"
						onclick={clearAll}
						class="flex h-10 items-center gap-[5px] rounded-[50px] bg-white px-[18px] text-[16px] leading-[140%] text-[#1D1D1B]"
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
								class="absolute top-[calc(100%+4px)] left-0 z-20 min-w-[180px] overflow-hidden rounded-[13px] bg-white shadow-lg"
							>
								{#each sortLabels as option (option)}
									<button
										type="button"
										onclick={() => {
											sortLabel = option;
											mobileSortOpen = false;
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
											sortLabel = option;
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
						onclick={handleSearch}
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
						onclick={clearAll}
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
			<div class="relative h-[500px] overflow-hidden rounded-[13px] bg-gray-200 dark:bg-gray-700">
				<div bind:this={desktopMapContainer} class="h-full w-full"></div>
				{#if !PUBLIC_YANDEX_MAP_KEY}
					<div class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90">
						<span class="px-4 text-center text-[14px] text-gray-500">Карта недоступна: не задан публичный API-ключ Yandex Maps</span>
					</div>
				{:else if mapLoadError}
					<div class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90">
						<span class="px-4 text-center text-[14px] text-gray-500">{mapLoadError}</span>
					</div>
				{:else if !mapApiReady}
					<div class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90">
						<span class="text-[14px] text-gray-400">Загрузка карты...</span>
					</div>
				{/if}
			</div>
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
					href={card.href as any}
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
					url: item.url as any
				}))
			}))}
		/>
	</Section.Root>
</div>
