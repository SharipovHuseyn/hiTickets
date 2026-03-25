<script lang="ts">
	import { page } from '$app/stores';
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
	import IconLocationPin from '$lib/assets/figma/icons/IconLocationPin.svelte';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { clickOutside } from '$lib/utils/clickOutside';

	// Параметры поиска из URL
	let destination = $state($page.url.searchParams.get('destination') ?? 'Москва');
	let checkIn = $state($page.url.searchParams.get('checkIn') ?? '');
	let checkOut = $state($page.url.searchParams.get('checkOut') ?? '');
	let adults = $state(Number($page.url.searchParams.get('adults') ?? 2));
	let children = $state(Number($page.url.searchParams.get('children') ?? 0));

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
	let sortBy = $state(hotelSearchSortOptions[0]);

	// Мобильный дровер фильтров
	let showFilters = $state(false);

	function toggleStar(star: number) {
		activeStars = activeStars.includes(star)
			? activeStars.filter((s) => s !== star)
			: [...activeStars, star];
	}

	function togglePolicy(policy: string) {
		activePolicies = activePolicies.includes(policy)
			? activePolicies.filter((p) => p !== policy)
			: [...activePolicies, policy];
	}

	function toggleAmenity(amenity: string) {
		activeAmenities = activeAmenities.includes(amenity)
			? activeAmenities.filter((a) => a !== amenity)
			: [...activeAmenities, amenity];
	}

	function clearAll() {
		activeStars = [];
		activePolicies = [];
		activeAmenities = [];
	}

	// Фильтрация и сортировка
	const filteredResults = $derived.by(() => {
		let results = hotelSearchResults.filter((hotel) => {
			if (activeStars.length > 0 && !activeStars.includes(hotel.stars)) return false;
			if (activePolicies.includes('Завтрак включён') && hotel.mealPolicy !== 'Завтрак включён')
				return false;
			if (activePolicies.includes('Бесплатная отмена') && hotel.cancellationPolicy !== 'Бесплатная отмена')
				return false;
			if (activePolicies.includes('Оплата на месте') && hotel.paymentPolicy !== 'Оплата на месте')
				return false;
			if (activeAmenities.length > 0 && !activeAmenities.every((a) => hotel.amenities.includes(a)))
				return false;
			return true;
		});

		if (sortBy === 'По цене ↑') results = [...results].sort((a, b) => a.price - b.price);
		else if (sortBy === 'По цене ↓') results = [...results].sort((a, b) => b.price - a.price);
		else if (sortBy === 'По рейтингу') results = [...results].sort((a, b) => b.rating - a.rating);

		return results;
	});

	function handleSearch() {
		// TODO: navigate with updated params
		const params = new URLSearchParams({ destination, checkIn, checkOut, adults: String(adults), children: String(children) });
		window.location.href = `/hotels/search?${params}`;
	}
</script>

<!-- Поисковая форма (compact) -->
<div class="sticky top-0 z-20 border-b border-gray-200 bg-white/95 backdrop-blur-sm dark:border-gray-700 dark:bg-gray-900/95">
	<div class="mx-auto w-full px-4 py-3 tablet:px-5 desktop:max-w-[1200px]">
		<div class="flex flex-col gap-2 tablet:flex-row tablet:items-center">
			<!-- Направление -->
			<div class="relative flex h-12 flex-1 items-center overflow-hidden rounded-[9px] border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800">
				<input
					type="text"
					bind:value={destination}
					placeholder="Куда хотите поехать?"
					class="h-full w-full bg-transparent px-4 text-[14px] text-base-text-color placeholder:text-gray-400 focus:outline-none"
				/>
				<span class="pointer-events-none pr-3 text-gray-400">
					<IconLocationPin />
				</span>
			</div>

			<!-- Даты -->
			<div class="flex h-12 overflow-hidden rounded-[9px] border border-gray-200 bg-white dark:border-gray-600 dark:bg-gray-800 tablet:w-[280px] tablet:shrink-0">
				<DateInput
					bind:value={checkIn}
					placeholder="Заезд"
					name="check-in"
					showClose={!!checkIn}
					className="rounded-l-[9px] border-r"
				/>
				<DateInput
					bind:value={checkOut}
					placeholder="Выезд"
					name="check-out"
					showClose={!!checkOut}
					className="rounded-r-[9px] border-l"
				/>
			</div>

			<!-- Гости -->
			<div
				class="relative tablet:w-[180px] tablet:shrink-0"
				use:clickOutside={() => { showGuestsDropdown = false; }}
			>
				<button
					type="button"
					onclick={() => (showGuestsDropdown = !showGuestsDropdown)}
					class="flex h-12 w-full items-center justify-between rounded-[9px] border border-gray-200 bg-white px-4 text-[14px] text-base-text-color hover:border-accent-blue dark:border-gray-600 dark:bg-gray-800"
				>
					<span class="truncate">{guestsLabel}</span>
					<IconChevronRight
						class={cn('size-4 text-accent-blue transition-transform shrink-0 ml-1', showGuestsDropdown && 'rotate-90')}
					/>
				</button>
				{#if showGuestsDropdown}
					<div class="absolute top-[calc(100%+4px)] left-0 z-30 w-56 rounded-[9px] border border-gray-200 bg-white p-3 shadow-lg dark:border-gray-600 dark:bg-gray-800">
						<div class="flex items-center justify-between py-2">
							<span class="text-13 text-base-text-color">Взрослые</span>
							<div class="flex items-center gap-2">
								<button
									type="button"
									onclick={() => (adults = Math.max(1, adults - 1))}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
								>−</button>
								<span class="w-4 text-center text-[14px]">{adults}</span>
								<button
									type="button"
									onclick={() => (adults = adults + 1)}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
								>+</button>
							</div>
						</div>
						<div class="flex items-center justify-between py-2">
							<span class="text-13 text-base-text-color">Дети</span>
							<div class="flex items-center gap-2">
								<button
									type="button"
									onclick={() => (children = Math.max(0, children - 1))}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
								>−</button>
								<span class="w-4 text-center text-[14px]">{children}</span>
								<button
									type="button"
									onclick={() => (children = children + 1)}
									class="flex size-7 items-center justify-center rounded-full border border-gray-300 text-accent-blue hover:border-accent-blue"
								>+</button>
							</div>
						</div>
					</div>
				{/if}
			</div>

			<!-- Кнопка поиска -->
			<button
				onclick={handleSearch}
				class="h-12 shrink-0 cursor-pointer rounded-[9px] bg-accent-blue px-6 text-[14px] font-medium text-white transition-colors hover:bg-hover-blue active:bg-active-blue tablet:w-[120px]"
			>
				Найти
			</button>
		</div>
	</div>
</div>

<!-- Основной контент -->
<main class="mx-auto w-full px-4 py-5 tablet:px-5 desktop:max-w-[1200px]">
	<!-- Кнопка фильтров на мобильном -->
	<div class="mb-4 flex items-center gap-3 tablet:hidden">
		<button
			type="button"
			onclick={() => (showFilters = !showFilters)}
			class="flex h-10 items-center gap-2 rounded-[9px] border border-gray-200 bg-white px-4 text-[14px] font-medium text-base-text-color dark:border-gray-600 dark:bg-section-bg"
		>
			<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
				<path d="M4 6h16M7 12h10M10 18h4" stroke-linecap="round"/>
			</svg>
			Фильтры
			{#if activeStars.length + activePolicies.length + activeAmenities.length > 0}
				<span class="flex size-5 items-center justify-center rounded-full bg-accent-blue text-[11px] text-white">
					{activeStars.length + activePolicies.length + activeAmenities.length}
				</span>
			{/if}
		</button>
		<span class="text-13 text-gray-500">{filteredResults.length} вариантов</span>
	</div>

	<!-- Мобильные фильтры (дровер) -->
	{#if showFilters}
		<div class="mb-5 rounded-[13px] border border-gray-200 bg-white p-4 tablet:hidden dark:border-gray-700 dark:bg-section-bg">
			<HotelSearchFilters
				{activeStars}
				{activePolicies}
				{activeAmenities}
				{sortBy}
				resultsCount={filteredResults.length}
				onStarToggle={toggleStar}
				onPolicyToggle={togglePolicy}
				onAmenityToggle={toggleAmenity}
				onSortChange={(s) => (sortBy = s)}
				onClearAll={clearAll}
			/>
		</div>
	{/if}

	<div class="flex gap-5">
		<!-- Sidebar: фильтры (только desktop) -->
		<aside class="hidden w-[260px] shrink-0 tablet:block">
			<div class="sticky top-20 rounded-[13px] border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-section-bg">
				<HotelSearchFilters
					{activeStars}
					{activePolicies}
					{activeAmenities}
					{sortBy}
					resultsCount={filteredResults.length}
					onStarToggle={toggleStar}
					onPolicyToggle={togglePolicy}
					onAmenityToggle={toggleAmenity}
					onSortChange={(s) => (sortBy = s)}
					onClearAll={clearAll}
				/>
			</div>
		</aside>

		<!-- Правая колонка: карта + результаты -->
		<div class="flex min-w-0 flex-1 flex-col gap-4">
			<!-- Карта (placeholder) -->
			<div class="h-[200px] overflow-hidden rounded-[13px] bg-gray-200 dark:bg-gray-700 tablet:h-[260px]">
				<div class="flex h-full items-center justify-center">
					<span class="text-[14px] text-gray-400">Карта появится после подключения backend</span>
				</div>
			</div>

			<!-- Заголовок результатов + сортировка (desktop только) -->
			<div class="hidden items-center justify-between tablet:flex">
				<p class="text-[14px] font-medium text-base-text-color">
					{filteredResults.length} вариантов в <span class="text-accent-blue">{destination}</span>
				</p>
			</div>

			<!-- Список карточек отелей -->
			{#if filteredResults.length > 0}
				<div class="flex flex-col gap-3">
					{#each filteredResults as hotel (hotel.id)}
						<HotelSearchResultCard
							{...hotel}
							className="min-h-40 tablet:min-h-[200px]"
						/>
					{/each}
				</div>
			{:else}
				<div class="flex flex-col items-center justify-center rounded-[13px] bg-section-bg py-16 text-center">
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
	</div>
</main>

<!-- Популярные направления -->
<div class="mx-auto mt-10 w-full px-4 tablet:px-5 desktop:max-w-[1200px]">
	<Section.Root aria-labelledby="title-popular-search">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-popular-search">Популярные направления</h2>
			<p>Вдохновитесь для следующего путешествия</p>
		</div>
		<ScrollRow>
			{#each hotelDestinationCards as card}
				<HotelDestinationCard
					name={card.name}
					href={card.href}
					imgSrc={card.img}
					className="h-[280px] w-[220px] shrink-0"
				/>
			{/each}
		</ScrollRow>
	</Section.Root>
</div>

<!-- Навигационный блок -->
<div class="mx-auto mt-10 w-full px-4 pb-12 tablet:px-5 desktop:max-w-[1200px]">
	<Section.Root>
		<HotelsNavigationBlock sections={hotelNavigationData} />
	</Section.Root>
</div>
