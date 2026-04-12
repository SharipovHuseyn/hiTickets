<script lang="ts">
	import { page } from '$app/state';
	import HotelSearchResultCard from '$lib/components/Hotels/HotelSearchResultCard.svelte';
	import HotelSearchFilters from '$lib/components/Hotels/HotelSearchFilters.svelte';
	import HotelDestinationCard from '$lib/components/Hotels/HotelDestinationCard.svelte';
	import HotelsNavigationBlock from '$lib/components/Hotels/HotelsNavigationBlock.svelte';
	import ScrollRow from '$lib/components/ScrollRow.svelte';
	import * as Section from '$lib/components/Section';
	import DateInput from '$lib/components/SearchForm/DateInput.svelte';
	import {
		hotelSearchResults,
		hotelSearchSortOptions,
		hotelDestinationCards,
		hotelNavigationData
	} from '$lib/placeholder.data';
	import { cn } from '$lib/utils';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { clickOutside } from '$lib/utils/clickOutside';
	import { fly } from 'svelte/transition';

	function getHotelPropertyType(hotelName: string) {
		return hotelName.toLowerCase().includes('apart')
			? 'Апартаменты, квартиры'
			: 'Отели, меблированные комнаты';
	}

	function isNearMetroLocation(location: string) {
		return !location.includes('Химки');
	}

	function getDistanceFromCenter(location: string) {
		if (location.includes('Химки')) return 28;
		if (location.includes('Космодамианская')) return 6;
		if (location.includes('Каланчёвская')) return 3;
		if (location.includes('Новослободская')) return 4;
		if (location.includes('Сущёвский вал')) return 5;
		if (location.includes('Новинский бульвар')) return 2;
		if (location.includes('Петровка')) return 1;
		if (location.includes('Тверская')) return 1;
		if (location.includes('Охотный ряд')) return 0;
		if (location.includes('Васильевская')) return 3;
		return 10;
	}

	// Параметры поиска из URL
	let destination = $state(page.url.searchParams.get('destination') ?? 'Москва');
	let checkIn = $state(page.url.searchParams.get('checkIn') ?? '');
	let checkOut = $state(page.url.searchParams.get('checkOut') ?? '');
	let adults = $state(Number(page.url.searchParams.get('adults') ?? 2));
	let children = $state(Number(page.url.searchParams.get('children') ?? 0));

	// Состояние гостей
	let showGuestsDropdown = $state(false);
	const guestsLabel = $derived.by(() => {
		const parts: string[] = [];
		if (adults > 0) parts.push(`${adults} взрослых`);
		if (children > 0) parts.push(`${children} ${children === 1 ? 'ребёнок' : 'ребёнка'}`);
		return parts.length > 0 ? parts.join(', ') : 'Гости';
	});

	// Фильтры
	let activeStars = $state<number[]>([]);
	let activePolicies = $state<string[]>([]);
	let activeAmenities = $state<string[]>([]);
	let activePropertyTypes = $state<string[]>([]);
	let nearMetro = $state(false);
	let priceMin = $state(0);
	let priceMax = $state(50000);
	let distanceMax = $state(30);
	let sortBy = $state(hotelSearchSortOptions[0]);

	// Переключатель вида
	const viewTabs = [
		{ id: 'all', label: 'Все' },
		{ id: 'hotels', label: 'Отели' },
		{ id: 'apartments', label: 'Апартаменты' }
	] as const;
	type ViewTab = (typeof viewTabs)[number];
	type ActiveView = ViewTab['id'];
	let activeView = $state<ActiveView>('all');

	// Мобильный дровер фильтров и карты
	let showFilters = $state(false);
	let showMap = $state(false);
	let mobileSortOpen = $state(false);
	let desktopSortOpen = $state(false);

	// Блокировка скролла страницы при открытых оверлеях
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

	const activeFiltersCount = $derived(
		activeStars.length +
			activePolicies.length +
			activeAmenities.length +
			activePropertyTypes.length +
			(nearMetro ? 1 : 0) +
			(priceMin > 0 || priceMax < 50000 ? 1 : 0) +
			(distanceMax < 30 ? 1 : 0)
	);

	// Пагинация результатов
	const PAGE_SIZE = 5;
	let visibleCount = $state(PAGE_SIZE);

	function resetPagination() {
		visibleCount = PAGE_SIZE;
	}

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

	// Фильтрация и сортировка
	const filteredResults = $derived.by(() => {
		let results = hotelSearchResults.filter((hotel) => {
			const propertyType = getHotelPropertyType(hotel.name);
			const isApartment = propertyType === 'Апартаменты, квартиры';
			const distanceFromCenter = getDistanceFromCenter(hotel.location);

			if (activeView === 'hotels' && isApartment) return false;
			if (activeView === 'apartments' && !isApartment) return false;
			if (activePropertyTypes.length > 0 && !activePropertyTypes.includes(propertyType)) {
				return false;
			}
			if (activeStars.length > 0 && !activeStars.includes(hotel.stars)) return false;
			if (nearMetro && !isNearMetroLocation(hotel.location)) return false;
			if (hotel.price < priceMin || hotel.price > priceMax) return false;
			if (distanceFromCenter > distanceMax) return false;
			if (activePolicies.includes('Завтрак включён') && hotel.mealPolicy !== 'Завтрак включён') {
				return false;
			}
			if (
				activePolicies.includes('Бесплатная отмена') &&
				hotel.cancellationPolicy !== 'Бесплатная отмена'
			) {
				return false;
			}
			if (activePolicies.includes('Оплата на месте') && hotel.paymentPolicy !== 'Оплата на месте') {
				return false;
			}
			if (
				activeAmenities.length > 0 &&
				!activeAmenities.every((a) => hotel.amenities.includes(a))
			) {
				return false;
			}
			return true;
		});

		if (sortBy === 'По цене ↑') results = [...results].sort((a, b) => a.price - b.price);
		else if (sortBy === 'По цене ↓') results = [...results].sort((a, b) => b.price - a.price);
		else if (sortBy === 'По рейтингу') results = [...results].sort((a, b) => b.rating - a.rating);

		return results;
	});

	function handleSearch() {
		// TODO: navigate with updated params
		const params = new URLSearchParams({
			destination,
			checkIn,
			checkOut,
			adults: String(adults),
			children: String(children)
		});
		window.location.href = `/hotels/search?${params}`;
	}
</script>

<!-- Поисковая форма (синяя шапка) -->
<div class="rounded-b-[25px] bg-accent-blue">
	<div class="w-full px-4 pb-4 tablet:px-5 desktop:px-8">
		<div class="flex flex-col gap-2 tablet:flex-row tablet:items-end">
			<!-- Направление -->
			<div
				class="relative flex h-12 flex-1 items-center overflow-hidden rounded-[9px] bg-white desktop:h-[65px]"
			>
				<input
					type="text"
					bind:value={destination}
					placeholder="Куда хотите поехать?"
					class="h-full w-full border-none bg-transparent px-4 text-[14px] text-base-text-color placeholder:text-gray-400 focus:outline-none desktop:text-[16px]"
				/>
			</div>

			<!-- Даты -->
			<div
				class="flex h-12 overflow-hidden rounded-[9px] bg-white tablet:w-[280px] tablet:shrink-0 desktop:h-[65px] desktop:w-[376px]"
			>
				<DateInput
					bind:value={checkIn}
					placeholder="Заезд"
					name="check-in"
					showClose={!!checkIn}
					className="rounded-l-[9px] border-r border-gray-100"
				/>
				<DateInput
					bind:value={checkOut}
					placeholder="Выезд"
					name="check-out"
					showClose={!!checkOut}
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
				class="h-12 shrink-0 cursor-pointer rounded-[9px] bg-[#FF7931] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[#e86a20] active:bg-[#d45e18] tablet:w-[120px] desktop:h-[65px] desktop:w-[243px] desktop:text-[16px]"
			>
				Найти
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
			<!-- Плейсхолдер карты (займёт всё оставшееся место) -->
			<div class="flex-1 bg-gray-200 dark:bg-gray-700">
				<div class="flex h-full items-center justify-center">
					<span class="text-[14px] text-gray-400">Карта появится после подключения backend</span>
				</div>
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
					Показать {filteredResults.length} вариантов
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
						<!-- Иконка корзины -->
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

			<!-- Счётчик + сортировка: Mobile — две пилюли стопкой -->
			<div class="flex flex-col gap-2 tablet:hidden">
				<div
					class="flex h-10 w-fit items-center rounded-[50px] bg-[rgba(255,255,255,0.6)] px-[19px]"
				>
					<span class="text-13 leading-[120%] font-medium text-[#1D1D1B]">
						{filteredResults.length} доступных вариантов
					</span>
				</div>
				<div class="relative w-fit" use:clickOutside={() => (mobileSortOpen = false)}>
					<button
						type="button"
						onclick={() => (mobileSortOpen = !mobileSortOpen)}
						class="flex h-10 items-center gap-2 rounded-[50px] bg-white pr-3 pl-4 text-13 leading-[140%] text-[#1D1D1B]"
					>
						<span>{sortBy}</span>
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
							{#each hotelSearchSortOptions as option (option)}
								<button
									type="button"
									onclick={() => {
										sortBy = option;
										mobileSortOpen = false;
									}}
									class="flex h-[46px] w-full items-center px-5 text-[15px] hover:bg-[#F4F4F4] {option ===
									sortBy
										? 'font-medium text-accent-blue'
										: 'text-[#1D1D1B]'}"
								>
									{option}
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>
			<!-- Tablet+: в ряд -->
			<div class="relative hidden h-10 items-center tablet:flex">
				<span
					class="flex h-full items-center rounded-[50px] bg-white/60 px-5 text-[16px] leading-[140%] font-medium text-[#1D1D1B]"
				>
					{filteredResults.length} доступных вариантов в {destination}
				</span>
				<div class="absolute right-0" use:clickOutside={() => (desktopSortOpen = false)}>
					<button
						type="button"
						onclick={() => (desktopSortOpen = !desktopSortOpen)}
						class="flex h-10 items-center gap-2 rounded-[50px] bg-white pr-3 pl-4 text-[16px] leading-[140%] text-[#1D1D1B]"
					>
						<span>{sortBy}</span>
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
							{#each hotelSearchSortOptions as option (option)}
								<button
									type="button"
									onclick={() => {
										sortBy = option;
										desktopSortOpen = false;
									}}
									class="flex h-[46px] w-full items-center px-5 text-[15px] hover:bg-[#F4F4F4] {option ===
									sortBy
										? 'font-medium text-accent-blue'
										: 'text-[#1D1D1B]'}"
								>
									{option}
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<!-- Список карточек отелей -->
			{#if filteredResults.length > 0}
				<div class="flex flex-col gap-3">
					{#each filteredResults.slice(0, visibleCount) as hotel (hotel.id)}
						<HotelSearchResultCard {...hotel} />
					{/each}
				</div>
				{#if visibleCount < filteredResults.length}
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
			{:else}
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
			{/if}
		</div>

		<!-- Правая колонка: карта (только desktop) -->
		<div class="hidden min-w-0 flex-1 desktop:block">
			<div class="h-[500px] overflow-hidden rounded-[13px] bg-gray-200 dark:bg-gray-700">
				<div class="flex h-full items-center justify-center">
					<span class="text-[14px] text-gray-400">Карта</span>
				</div>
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
