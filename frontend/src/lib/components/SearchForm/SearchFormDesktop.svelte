<script lang="ts">
	import SearchInput from './SearchInput.svelte';
	import DateInput from './DateInput.svelte';
	import PassengerSelector from './PassengerSelector.svelte';
	import SwithCircleHorizontalArrows from '$lib/components/icons/SwithCircleHorizontalArrows.svelte';
	import IconToggle from '$lib/assets/figma/icons/IconToggle.svelte';
	import { cn } from '$lib/utils';
	import { createAutocomplete } from '$lib/utils/autocomplete.svelte';
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';

	interface LocationData {
		name: string;
		iataCode: string;
	}

	interface SearchFormDesktopProps {
		class?: string;
		from?: LocationData | null;
		to?: LocationData | null;
	}

	let {
		class: className = '',
		from: fromProp = null,
		to: toProp = null
	}: SearchFormDesktopProps = $props();

	// Инициализируем поля формы из props
	let from = $state(fromProp?.name || 'Москва');
	let fromCode = $state(fromProp?.iataCode || 'MOW');
	let to = $state(toProp?.name || 'Пхукет');
	let toCode = $state(toProp?.iataCode || '');
	let departureDate = $state('12 сентября, ср');
	let returnDate = $state('');
	let passengers = $state(1);
	let cabinClass = $state('Эконом класс');
	let checkOnAviasales = $state(false);

	// Autocomplete instances
	const fromAutocomplete = createAutocomplete({
		locale: 'ru',
		types: ['city', 'airport'],
		debounceMs: 300,
		cacheTTL: 5 * 60 * 1000,
		groupByCity: true // Группируем города с аэропортами
	});

	const toAutocomplete = createAutocomplete({
		locale: 'ru',
		types: ['city', 'airport'],
		debounceMs: 300,
		cacheTTL: 5 * 60 * 1000,
		groupByCity: true // Группируем города с аэропортами
	});

	// Популярные направления
	const popularRoutes = [
		{ label: 'Москва — Астана' },
		{ label: 'Москва — Бангкок' },
		{ label: 'Москва — Париж' }
	];

	// Реактивно обновляем поля при изменении props
	$effect(() => {
		if (fromProp) {
			from = fromProp.name;
			fromCode = fromProp.iataCode;
		}
		if (toProp) {
			to = toProp.name;
			toCode = toProp.iataCode;
		}
	});

	function swapCities() {
		[from, to] = [to, from];
		[fromCode, toCode] = [toCode, fromCode];
	}

	function handleSearch() {
		console.log('Search:', {
			from,
			to,
			departureDate,
			returnDate,
			passengers,
			cabinClass,
			checkOnAviasales
		});
	}

	function handlePopularRouteClick(route: string) {
		console.log('Popular route clicked:', route);
		// TODO: Implement route parsing and search
	}

	// From autocomplete handlers
	function handleFromInput(value: string) {
		fromAutocomplete.search(value);
	}

	function handleFromSelect(result: AutocompleteResult) {
		from = result.name;
		fromCode = result.code;
		fromAutocomplete.clear();
	}

	function handleFromKeyDown(event: KeyboardEvent) {
		const maxIndex = fromAutocomplete.results.length - 1;

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			const newIndex = Math.min(fromAutocomplete.selectedIndex + 1, maxIndex);
			fromAutocomplete.setSelectedIndex(newIndex);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			const newIndex = Math.max(fromAutocomplete.selectedIndex - 1, -1);
			fromAutocomplete.setSelectedIndex(newIndex);
		} else if (event.key === 'Enter' && fromAutocomplete.selectedIndex >= 0) {
			event.preventDefault();
			const selected = fromAutocomplete.results[fromAutocomplete.selectedIndex];
			if (selected) {
				handleFromSelect(selected);
			}
		} else if (event.key === 'Escape') {
			event.preventDefault();
			fromAutocomplete.clear();
		}
	}

	// To autocomplete handlers
	function handleToInput(value: string) {
		toAutocomplete.search(value);
	}

	function handleToSelect(result: AutocompleteResult) {
		to = result.name;
		toCode = result.code;
		toAutocomplete.clear();
	}

	function handleToKeyDown(event: KeyboardEvent) {
		const maxIndex = toAutocomplete.results.length - 1;

		if (event.key === 'ArrowDown') {
			event.preventDefault();
			const newIndex = Math.min(toAutocomplete.selectedIndex + 1, maxIndex);
			toAutocomplete.setSelectedIndex(newIndex);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			const newIndex = Math.max(toAutocomplete.selectedIndex - 1, -1);
			toAutocomplete.setSelectedIndex(newIndex);
		} else if (event.key === 'Enter' && toAutocomplete.selectedIndex >= 0) {
			event.preventDefault();
			const selected = toAutocomplete.results[toAutocomplete.selectedIndex];
			if (selected) {
				handleToSelect(selected);
			}
		} else if (event.key === 'Escape') {
			event.preventDefault();
			toAutocomplete.clear();
		}
	}
</script>

<div class={cn('relative w-full', className)}>
	<!-- Main Search Form -->
	<div
		class="bg-white/17 rounded-default w-full border border-gray-400 p-5 backdrop-blur-[3px]"
	>
		<div class="flex w-full items-center gap-2">
			<!-- From/To Section -->
			<div class="relative inline-grid flex-none grid-cols-[max-content] grid-rows-[max-content]">
				<SearchInput
					bind:value={from}
					bind:code={fromCode}
					placeholder="Откуда"
					class="col-1 row-1 w-[180px]"
					autocompleteResults={fromAutocomplete.results}
					loading={fromAutocomplete.loading}
					selectedIndex={fromAutocomplete.selectedIndex}
					oninput={handleFromInput}
					onselect={handleFromSelect}
					onkeydown={handleFromKeyDown}
				/>
				<SearchInput
					bind:value={to}
					bind:code={toCode}
					placeholder="Куда"
					class="col-1 row-1 ml-[188px] w-[180px]"
					autocompleteResults={toAutocomplete.results}
					loading={toAutocomplete.loading}
					selectedIndex={toAutocomplete.selectedIndex}
					oninput={handleToInput}
					onselect={handleToSelect}
					onkeydown={handleToKeyDown}
				/>

				<!-- Swap Button -->
				<button
					type="button"
					onclick={swapCities}
					class="col-1 row-1 z-10 ml-[169px] mt-[18px] flex size-[30px] items-center justify-center rounded-full transition-all hover:opacity-90 active:opacity-80"
					aria-label="Поменять города местами"
				>
					<SwithCircleHorizontalArrows aria-hidden="true" />
				</button>
			</div>

			<!-- Dates Section -->
			<div class="rounded-sm h-[65px] flex-1 min-w-0 overflow-hidden bg-white">
				<div class="flex h-full w-full items-center justify-between">
					<DateInput
						bind:value={departureDate}
						placeholder="Туда"
						showClose={!!departureDate}
						class="border-gray-100 rounded-l-sm flex-1 min-w-0 border-r"
					/>
					<DateInput
						bind:value={returnDate}
						placeholder="Обратно"
						showClose={!!returnDate}
						class="flex-1 min-w-0"
					/>
				</div>
			</div>

			<!-- Passengers Section -->
			<PassengerSelector bind:passengers bind:cabinClass class="flex-none w-[150px]" />

			<!-- Search Button -->
			<button
				type="button"
				onclick={handleSearch}
				class="cursor-pointer rounded-sm bg-accent-blue hover:bg-hover-blue active:bg-active-blue border-accent-blue flex-none flex items-center justify-center whitespace-nowrap border px-5 py-[21px] text-base font-medium leading-[1.4] text-white transition-all"
			>
				Найти билеты
			</button>
		</div>
	</div>

	<!-- Popular Routes -->
	<div class="mt-5 flex items-center gap-[11px]">
		<p class="text-base font-medium leading-[1.2] text-white">Часто ищут</p>
		<div class="flex items-center gap-2">
			{#each popularRoutes as route}
				<button
					type="button"
					onclick={() => handlePopularRouteClick(route.label)}
					class="rounded-full border border-white/20 px-[10px] py-1 text-sm font-normal leading-[22px] text-white transition-all hover:border-white/40 hover:bg-white/10"
				>
					{route.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- Aviasales Toggle -->
	<div class="mt-3 flex items-center gap-3">
		<button
			type="button"
			onclick={() => (checkOnAviasales = !checkOnAviasales)}
			class="flex items-center gap-3 transition-opacity hover:opacity-80"
			aria-label="Проверить на Aviasales"
		>
			<IconToggle class="h-[18px] w-[34px]" active={checkOnAviasales} />
			<p class="text-base font-normal leading-[22px] text-white">Проверить на Aviasales</p>
		</button>
	</div>
</div>
