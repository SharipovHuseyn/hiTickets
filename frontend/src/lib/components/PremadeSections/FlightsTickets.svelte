<script lang="ts">
	import { browser } from '$app/environment';
	import { replaceState } from '$app/navigation';
	import type { NormalizedDirection } from '$lib/api/flights';
	import * as Section from '$lib/components/Section';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import type { EnrichedFlightTicket } from '$lib/server/cms/flights-types';
	import type { UserGeo, UserPrefs } from '$lib/types';
	import { cn } from '$lib/utils';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import { IconChevronDown } from '../icons';
	import SelectorButtonGroup from '../ui/SelectorButtonGroup.svelte';

	interface Props {
		sectionId: string;
		title: string;
		subtitle?: string;
		city: any;
		userGeo: UserGeo | undefined;
		userPrefs: UserPrefs | undefined;
		filters: { mode: string } | undefined;
		flightsData: EnrichedFlightTicket[] | undefined;
		filterButtons: { label: string; value: string }[];
	}

	let {
		title,
		subtitle,
		city,
		userGeo,
		filters,
		flightsData,
		sectionId = 'flights-tickets',
		filterButtons
	}: Props = $props();

	let visibleCount = $state<number>(10);

	// Текущий режим фильтрации
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct' | 'transfer'>(
		(filters?.mode as 'upcoming' | 'cheapest' | 'direct' | 'transfer') || 'upcoming'
	);

	// Сырые данные рейсов (все рейсы с сервера)
	const rawFlights = $derived<EnrichedFlightTicket[]>(flightsData ? flightsData : []);

	// Отфильтрованные рейсы согласно currentMode (клиентская фильтрация)
	const flights = $derived.by(() => {
		if (rawFlights.length === 0) return [];

		const today = new Date();
		const tomorrow = new Date(today);
		tomorrow.setDate(tomorrow.getDate() + 1);
		const todayStr = today.toISOString().split('T')[0];
		const tomorrowStr = tomorrow.toISOString().split('T')[0];

		switch (currentMode) {
			case 'upcoming':
				// Ближайшие даты - фильтр сегодня/завтра, сортировка по дате
				return rawFlights
					.filter((f) => {
						const departDate = f.departDate.split('T')[0];
						return departDate === todayStr || departDate === tomorrowStr;
					})
					.sort((a, b) => new Date(a.departDate).getTime() - new Date(b.departDate).getTime());

			case 'cheapest':
				// Самые дешевые - сортировка по цене
				return [...rawFlights].sort((a, b) => a.price - b.price);

			case 'direct':
				// Прямые рейсы - фильтр transfers === 0
				return rawFlights.filter((f) => f.transfers === 0).sort((a, b) => a.price - b.price);

			case 'transfer':
				// Рейсы с пересадкой - фильтр transfers > 0
				return rawFlights.filter((f) => f.transfers > 0).sort((a, b) => a.price - b.price);

			default:
				return rawFlights;
		}
	});

	// Синхронизация при изменении города
	$effect(() => {
		if (city?.iataCode) {
			visibleCount = 10;
			currentMode =
				(filters?.mode as 'upcoming' | 'cheapest' | 'direct' | 'transfer') || 'upcoming';
		}	
	});

	// Переключение режима (без API запросов - только локальная фильтрация)
	function setMode(mode: string) {
		if (!browser) return;
		if (mode === currentMode) return;

		if (mode !== 'upcoming' && mode !== 'cheapest' && mode !== 'direct' && mode !== 'transfer') {
			console.warn('[FLIGHTS] Invalid mode:', mode);
			return;
		}

		currentMode = mode;
		visibleCount = 10; // Сброс пагинации

		// Обновляем URL без перезагрузки
		const url = new URL(window.location.href);
		url.searchParams.set('mode', mode);
		replaceState('', url.toString());
	}
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	<SelectorButtonGroup activeMode={currentMode} buttons={filterButtons} {setMode} />
	{#if flights.length === 0}
		<p class="mb-3 text-center text-gray-500">Билеты не найдены</p>
	{:else}
		<ul class="mb-3 flex flex-col gap-3">
			{#each flights.slice(0, visibleCount) as flight (flight.id)}
				<li>
					<TicketPreviewItem
						imgUrl={flight.airline ? getAirlineLogoUrl(flight.airline.iataCode) : ''}
						airlineName={flight.airline?.name || 'Неизвестная авиакомпания'}
						iataCode={flight.airline?.iataCode || '-'}
						start={{
							city: flight?.origin?.name || flight?.origin?.iataCode,
							airport: flight?.origin?.iataCode,
							time: new Date(flight?.departDate).toLocaleTimeString('ru-RU', {
								hour: '2-digit',
								minute: '2-digit'
							}),
							date: flight?.departDate
						}}
						end={{
							city: flight?.destination?.name || flight?.destination?.iataCode,
							airport: flight?.destination?.iataCode,
							time: flight?.arrivalDate
								? new Date(flight?.arrivalDate).toLocaleTimeString('ru-RU', {
										hour: '2-digit',
										minute: '2-digit'
									})
								: '—',
							date: flight?.arrivalDate || flight?.departDate
						}}
						price={flight?.price}
						transfers={flight?.transfers}
						duration={flight?.duration}
						isCheapest={flight?.badges?.includes('cheapest') ?? false}
						isFastest={flight?.badges?.includes('fastest') ?? false}
						isLongLayover={flight?.badges?.includes('long_layover') ?? false}
						bookingUrl={flight?.bookingUrl}
					/>
				</li>
			{/each}
		</ul>
		{#if flights.length > visibleCount}
			<button
				onclick={() => (visibleCount += 10)}
				class={cn(
					'inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-default',
					'transition-default border border-gray-200 font-medium',
					'bg-white hover:bg-selected-blue hover:text-accent-blue'
				)}
			>
				<span>Показать ещё</span><IconChevronDown />
			</button>
		{/if}
	{/if}
</Section.Root>
