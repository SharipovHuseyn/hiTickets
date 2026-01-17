<script lang="ts">
	import SearchInput from './SearchInput.svelte';
	import DateInput from './DateInput.svelte';
	import PassengerSelector from './PassengerSelector.svelte';
	import PassengerSelectorDropdown from './PassengerSelectorDropdown.svelte';
	import AutocompleteDropdown from './AutocompleteDropdown.svelte';
	import DateRangeCalendar from './DateRangeCalendar.svelte';
	import SwithCircleHorizontalArrows from '$lib/components/icons/SwithCircleHorizontalArrows.svelte';
	import IconToggle from '$lib/assets/figma/icons/IconToggle.svelte';
	import { cn } from '$lib/utils';
	import { clickOutside } from '$lib/utils/clickOutside';
	import { createAutocomplete } from '$lib/utils/autocomplete.svelte';
	import { formatDateDisplay } from '$lib/utils/dateFormat';
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';
	import type { DateRange } from 'bits-ui';
	import { today, getLocalTimeZone } from '@internationalized/date';
	import { browser } from '$app/environment';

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
	let adults = $state(1);
	let children = $state(0);
	let infants = $state(0);
	let cabinClass = $state('Эконом класс');
	let cabinClassType = $state<'economy' | 'business'>('economy');
	let checkOnAviasales = $state(false);
	let showPassengerSelector = $state(false);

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

	// Отслеживание активного поля для управления видимостью dropdown
	let activeField = $state<'from' | 'to' | null>(null);

	// Управление календарём
	let showCalendar = $state(false);
	let calendarInitiator = $state<'departure' | 'return' | null>(null);
	let dateRange = $state<DateRange | undefined>(
		browser
			? {
					start: today(getLocalTimeZone()),
					end: undefined
				}
			: undefined
	);

	// Синхронизация отображаемых дат с dateRange
	$effect(() => {
		if (dateRange?.start) {
			departureDate = formatDateDisplay(dateRange.start);
		}
		if (dateRange?.end) {
			returnDate = formatDateDisplay(dateRange.end);
		} else {
			returnDate = '';
		}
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

	// Calendar handlers
	function handleOpenCalendar(initiator: 'departure' | 'return') {
		calendarInitiator = initiator;
		showCalendar = true;
		// Закрываем autocomplete dropdowns и passenger selector
		activeField = null;
		showPassengerSelector = false;
	}

	function handleCalendarChange(newRange: DateRange | undefined) {
		dateRange = newRange;

		// Закрываем календарь после выбора обеих дат
		if (newRange?.start && newRange?.end) {
			showCalendar = false;
			calendarInitiator = null;
		}
	}

	function handleNoReturn() {
		// Убираем дату возврата
		if (dateRange) {
			dateRange = {
				start: dateRange.start,
				end: undefined
			};
		}
		showCalendar = false;
		calendarInitiator = null;
	}

	// Passenger selector handlers
	function handleOpenPassengerSelector() {
		showPassengerSelector = !showPassengerSelector;
		// Закрываем другие dropdowns
		activeField = null;
		showCalendar = false;
		calendarInitiator = null;
	}

	function handlePassengerUpdate(data: {
		adults: number;
		children: number;
		infants: number;
		cabinClass: 'economy' | 'business';
	}) {
		adults = data.adults;
		children = data.children;
		infants = data.infants;
		cabinClassType = data.cabinClass;

		// Обновляем общее количество пассажиров и текстовое представление класса
		passengers = adults + children + infants;
		cabinClass = data.cabinClass === 'economy' ? 'Эконом класс' : 'Бизнес класс';
	}

	// From autocomplete handlers
	function handleFromInput(value: string) {
		activeField = 'from';
		fromAutocomplete.search(value);
	}

	function handleFromSelect(result: AutocompleteResult) {
		from = result.name;
		fromCode = result.code;
		activeField = null;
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
			activeField = null;
			fromAutocomplete.clear();
		}
	}

	// To autocomplete handlers
	function handleToInput(value: string) {
		activeField = 'to';
		toAutocomplete.search(value);
	}

	function handleToSelect(result: AutocompleteResult) {
		to = result.name;
		toCode = result.code;
		activeField = null;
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
			activeField = null;
			toAutocomplete.clear();
		}
	}
</script>

<div class={cn('relative w-full', className)}>
	<!-- Main Search Form -->
	<div class="bg-white/17 rounded-default w-full border border-gray-400 p-5 backdrop-blur-[3px]">
		<div class="flex w-full items-center gap-2">
			<!-- From/To Section -->
			<div class="relative inline-grid flex-none grid-cols-[max-content] grid-rows-[max-content]">
				<!-- From Input Wrapper -->
				<div
					class="col-1 row-1 relative"
					use:clickOutside={() => {
						if (activeField === 'from') {
							activeField = null;
							fromAutocomplete.clear();
						}
					}}
				>
					<SearchInput
						bind:value={from}
						bind:code={fromCode}
						placeholder="Откуда"
						class="w-[180px]"
						loading={fromAutocomplete.loading}
						oninput={handleFromInput}
						onkeydown={handleFromKeyDown}
					/>
					{#if activeField === 'from' && fromAutocomplete.searched && !fromAutocomplete.loading}
						<AutocompleteDropdown
							results={fromAutocomplete.results}
							query={from}
							selectedIndex={fromAutocomplete.selectedIndex}
							onselect={handleFromSelect}
						/>
					{/if}
				</div>

				<!-- To Input Wrapper -->
				<div
					class="col-1 row-1 relative ml-[188px]"
					use:clickOutside={() => {
						if (activeField === 'to') {
							activeField = null;
							toAutocomplete.clear();
						}
					}}
				>
					<SearchInput
						bind:value={to}
						bind:code={toCode}
						placeholder="Куда"
						class="w-[180px]"
						loading={toAutocomplete.loading}
						oninput={handleToInput}
						onkeydown={handleToKeyDown}
					/>
					{#if activeField === 'to' && toAutocomplete.searched && !toAutocomplete.loading}
						<AutocompleteDropdown
							results={toAutocomplete.results}
							query={to}
							selectedIndex={toAutocomplete.selectedIndex}
							onselect={handleToSelect}
						/>
					{/if}
				</div>
				<button
					type="button"
					onclick={swapCities}
					class="col-1 row-1 z-10 ml-[169px] mt-[18px] flex size-[30px] items-center justify-center rounded-full transition-all hover:opacity-90 active:opacity-80"
					aria-label="Поменять города местами"
				>
					<SwithCircleHorizontalArrows aria-hidden="true" />
				</button>
			</div>

			<!-- Dates Section with Calendar Wrapper -->
			<div
				class="relative min-w-0 flex-1"
				use:clickOutside={() => {
					if (showCalendar) {
						showCalendar = false;
						calendarInitiator = null;
					}
				}}
			>
				<div class="h-[65px] overflow-hidden rounded-sm bg-white">
					<div class="flex h-full w-full items-center justify-between">
						<DateInput
							bind:value={departureDate}
							placeholder="Туда"
							showClose={!!departureDate}
							class="min-w-0 flex-1 rounded-l-sm border-r border-gray-100"
							onOpenCalendar={() => handleOpenCalendar('departure')}
						/>
						<DateInput
							bind:value={returnDate}
							placeholder="Обратно"
							showClose={!!returnDate}
							class="min-w-0 flex-1"
							onOpenCalendar={() => handleOpenCalendar('return')}
						/>
					</div>
				</div>

				<!-- Calendar Dropdown -->
				{#if showCalendar}
					<DateRangeCalendar
						bind:value={dateRange}
						onValueChange={handleCalendarChange}
						onNoReturnClick={handleNoReturn}
						class={cn(
							'z-9999 absolute top-full',
							calendarInitiator === 'return' ? 'right-0' : 'left-0'
						)}
					/>
				{/if}
			</div>

			<!-- Passengers Section -->
			<div
				class="relative w-[150px] flex-none"
				use:clickOutside={() => {
					if (showPassengerSelector) {
						showPassengerSelector = false;
					}
				}}
			>
				<PassengerSelector bind:passengers bind:cabinClass onOpen={handleOpenPassengerSelector} />

				<!-- Passenger Selector Dropdown -->
				{#if showPassengerSelector}
					<PassengerSelectorDropdown
						bind:adults
						bind:children
						bind:infants
						bind:cabinClass={cabinClassType}
						onUpdate={handlePassengerUpdate}
						class="absolute right-0 top-full z-[9999] mt-1"
					/>
				{/if}
			</div>

			<!-- Search Button -->
			<button
				type="button"
				onclick={handleSearch}
				class="bg-accent-blue hover:bg-hover-blue active:bg-active-blue border-accent-blue flex flex-none cursor-pointer items-center justify-center whitespace-nowrap rounded-sm border px-5 py-[21px] text-base font-medium leading-[1.4] text-white transition-all"
			>
				Найти билеты
			</button>
		</div>
	</div>

	<div class="mt-5 flex w-full items-center justify-between ">
		<!-- Popular Routes -->
		<div class="flex items-center gap-[11px]">
			<p class="text-base font-medium leading-[1.2] text-white">Часто ищут</p>
			<div class="flex items-center gap-2">
				{#each popularRoutes as route}
					<button
						type="button"
						onclick={() => handlePopularRouteClick(route.label)}
						class="rounded-full border border-white/20 px-2.5 py-1 text-sm font-normal leading-[22px] text-white transition-all hover:border-white/40 hover:bg-white/10"
					>
						{route.label}
					</button>
				{/each}
			</div>
		</div>

		<!-- Aviasales Toggle -->
		<div class="flex items-center gap-3">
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
</div>
