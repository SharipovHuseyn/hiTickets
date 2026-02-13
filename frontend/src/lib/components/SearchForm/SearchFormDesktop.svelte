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
	import { searchFormState } from '$lib/states/search-form.svelte';
	import type { AutocompleteResult } from '$lib/api/autocomplete-client';
	import type { DateRange } from 'bits-ui';
	import { today, getLocalTimeZone } from '@internationalized/date';
	import { browser } from '$app/environment';

	interface Props {
		class?: string;
	}

	let { class: className = '' }: Props = $props();
	let showPassengerSelector = $state(false);

	// Autocomplete instances
	const fromAutocomplete = createAutocomplete({
		locale: 'ru',
		types: ['city', 'airport'],
		debounceMs: 300,
		cacheTTL: 5 * 60 * 1000,
		groupByCity: true
	});

	const toAutocomplete = createAutocomplete({
		locale: 'ru',
		types: ['city', 'airport'],
		debounceMs: 300,
		cacheTTL: 5 * 60 * 1000,
		groupByCity: true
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

	// Популярные направления
	const popularRoutes = [
		{ label: 'Москва — Астана' },
		{ label: 'Москва — Бангкок' },
		{ label: 'Москва — Париж' }
	];

	// Автоматический пересчет passengers
	$effect(() => {
		searchFormState.passengers =
			searchFormState.adults + searchFormState.children + searchFormState.infants;
	});

	// Синхронизация dateRange с searchFormState
	$effect(() => {
		if (dateRange?.start) {
			searchFormState.departureDate = formatDateDisplay(dateRange.start);
		}
		if (dateRange?.end) {
			searchFormState.returnDate = formatDateDisplay(dateRange.end);
		} else {
			searchFormState.returnDate = null;
		}
	});

	function swapCities() {
		const temp = searchFormState.from;
		searchFormState.from = searchFormState.to;
		searchFormState.to = temp;
	}

	function handleSearch() {
		console.log('Search:', {
			from: searchFormState.from,
			to: searchFormState.to,
			departureDate: searchFormState.departureDate,
			returnDate: searchFormState.returnDate,
			passengers: searchFormState.passengers,
			cabinClass: searchFormState.cabinClass,
			checkOnAviasales: searchFormState.checkOnAviasales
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

	// From autocomplete handlers
	function handleFromInput(value: string) {
		activeField = 'from';
		fromAutocomplete.search(value);
	}

	function handleFromSelect(result: AutocompleteResult) {
		searchFormState.from = { name: result.name, iataCode: result.iataCode };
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
		searchFormState.to = { name: result.name, iataCode: result.iataCode };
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

<!-- TODO: Как именно или откуда берем данные о "часто ищут?" -->
<!-- TODO: Что происходит при клике на этот объект часто ищут? -->
<div class={cn('relative w-full', className)}>
	<!-- Main Search Form -->
	<div
		class="w-full rounded-default border border-gray-400 bg-white/17 p-2.5 backdrop-blur-[3px] tablet:p-5"
	>
		<div class="flex w-full flex-col items-center gap-2 desktop:flex-row">
			<!-- From/To Section -->
			<div class="relative flex w-full flex-col items-center gap-0 tablet:flex-row tablet:gap-2">
				<!-- Departure From Input Wrapper -->
				<div
					class="relative w-full border-b border-b-gray-200 tablet:border-none"
					use:clickOutside={() => {
						if (activeField === 'from') {
							activeField = null;
							fromAutocomplete.clear();
						}
					}}
				>
					<SearchInput
						value={searchFormState.from?.name || ''}
						iataCode={searchFormState.from?.iataCode || ''}
						placeholder="Откуда"
						className="rounded-t-sm tablet:rounded-sm"
						loading={fromAutocomplete.loading}
						oninput={handleFromInput}
						onkeydown={handleFromKeyDown}
					/>
					{#if activeField === 'from' && fromAutocomplete.searched && !fromAutocomplete.loading}
						<AutocompleteDropdown
							results={fromAutocomplete.results}
							query={searchFormState.from?.name || ''}
							selectedIndex={fromAutocomplete.selectedIndex}
							onselect={handleFromSelect}
						/>
					{/if}
				</div>

				<!-- Arrival To Input Wrapper -->
				<div
					class="relative w-full"
					use:clickOutside={() => {
						if (activeField === 'to') {
							activeField = null;
							toAutocomplete.clear();
						}
					}}
				>
					<SearchInput
						value={searchFormState.to?.name || ''}
						iataCode={searchFormState.to?.iataCode || ''}
						placeholder="Куда"
						className="rounded-b-sm tablet:rounded-sm"
						loading={toAutocomplete.loading}
						oninput={handleToInput}
						onkeydown={handleToKeyDown}
					/>
					{#if activeField === 'to' && toAutocomplete.searched && !toAutocomplete.loading}
						<AutocompleteDropdown
							results={toAutocomplete.results}
							query={searchFormState.to?.name || ''}
							selectedIndex={toAutocomplete.selectedIndex}
							onselect={handleToSelect}
						/>
					{/if}
				</div>
				<button
					type="button"
					onclick={swapCities}
					class="absolute top-1/2 right-2 flex size-[30px] -translate-y-1/2 items-center justify-center rounded-full transition-all hover:opacity-90 active:opacity-80 tablet:left-1/2 tablet:-translate-x-1/2"
					aria-label="Поменять пункты прибытия и отправления местами"
				>
					<SwithCircleHorizontalArrows aria-hidden="true" />
				</button>
			</div>

			<div class="flex w-full flex-col gap-2 tablet:flex-row">
				<!-- Dates Section with Calendar Wrapper -->
				<div
					class="relative w-full min-w-0 tablet:flex-1"
					use:clickOutside={() => {
						if (showCalendar) {
							showCalendar = false;
							calendarInitiator = null;
						}
					}}
				>
					<div
						class="flex h-[65px] w-full items-center justify-between overflow-hidden rounded-sm bg-white"
					>
						<DateInput
							value={searchFormState.departureDate}
							placeholder="Туда"
							name="departure"
							showClose={!!searchFormState.departureDate}
							className="rounded-l-sm border-r"
							onOpenCalendar={() => handleOpenCalendar('departure')}
						/>
						<DateInput
							value={searchFormState.returnDate || ''}
							placeholder="Обратно"
							name="return"
							showClose={!!searchFormState.returnDate}
							className="rounded-r-sm border-l"
							onOpenCalendar={() => handleOpenCalendar('return')}
						/>
					</div>

					<!-- Calendar Dropdown -->
					{#if showCalendar}
						<DateRangeCalendar
							bind:value={dateRange}
							onValueChange={handleCalendarChange}
							onNoReturnClick={handleNoReturn}
							class={cn(
								'absolute top-full z-9999',
								calendarInitiator === 'return' ? '-right-17 translate-x-1/2' : 'left-0'
							)}
						/>
					{/if}
				</div>

				<div class="flex flex-col gap-2 tablet:flex-1 tablet:flex-row">
					<!-- Passengers Section -->
					<div
						class="relative w-full"
						use:clickOutside={() => {
							if (showPassengerSelector) {
								showPassengerSelector = false;
							}
						}}
					>
						<PassengerSelector
							passengers={searchFormState.passengers}
							cabinClass={searchFormState.cabinClass === 'economy'
								? 'Эконом класс'
								: 'Бизнес класс'}
							onOpen={handleOpenPassengerSelector}
							visible={showPassengerSelector}
						/>

						<!-- Passenger Selector Dropdown -->
						{#if showPassengerSelector}
							<PassengerSelectorDropdown
								bind:adults={searchFormState.adults}
								bind:children={searchFormState.children}
								bind:infants={searchFormState.infants}
								bind:cabinClass={searchFormState.cabinClass}
								class="absolute top-full left-0 z-9999 mt-1"
							/>
						{/if}
					</div>

					<!-- Search Button -->
					<button
						onclick={handleSearch}
						class="flex w-full cursor-pointer items-center justify-center rounded-sm border border-accent-blue bg-accent-blue px-5 py-[21px] text-base leading-[1.4] font-medium whitespace-nowrap text-white transition-all hover:bg-hover-blue active:bg-active-blue tablet:w-fit"
					>
						Найти билеты
					</button>
				</div>
			</div>
		</div>
	</div>

	<div class="mt-5 flex w-full items-center justify-between">
		<!-- Popular Routes -->
		<div class="hidden items-center gap-[11px] tablet:flex">
			<p class="text-base leading-[1.2] font-medium text-white">Часто ищут</p>
			<div class="flex items-center gap-2">
				{#each popularRoutes as route}
					<button
						type="button"
						onclick={() => handlePopularRouteClick(route.label)}
						class="rounded-full border border-white/20 px-2.5 py-1 text-sm leading-[22px] font-normal text-white transition-all hover:border-white/40 hover:bg-white/10"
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
				id="aviasales-toggle"
				onclick={() => (searchFormState.checkOnAviasales = !searchFormState.checkOnAviasales)}
				class="flex items-center gap-3 transition-opacity hover:opacity-80"
				aria-label="Проверить на Aviasales"
			>
				<IconToggle
					className="h-[25px] w-12 tablet:h-[18px] tablet:w-[34px]"
					active={searchFormState.checkOnAviasales}
				/>
			</button>
			<label for="aviasales-toggle" class="text-sm text-white md:text-base"
				>Проверить на Aviasales</label
			>
		</div>
	</div>
</div>
