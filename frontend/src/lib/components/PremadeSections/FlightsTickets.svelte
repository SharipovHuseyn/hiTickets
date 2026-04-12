<script lang="ts">
	import { browser } from '$app/environment';
	import { replaceState } from '$app/navigation';
	import { SvelteDate } from 'svelte/reactivity';
	import * as Section from '$lib/components/Section';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import type { EnrichedFlightTicket } from '$lib/server/cms/flights-types';
	import type { UserPrefs } from '$lib/types';
	import { cn } from '$lib/utils';
	import { IconChevronDown } from '../icons';
	import SelectorButtonGroup from '../ui/SelectorButtonGroup.svelte';

	interface Props {
		title: string;
		city: any;
		filters: { mode: string } | undefined;
		flightsData: EnrichedFlightTicket[] | undefined;
		filterButtons: { label: string; value: string }[];
		userPrefs?: UserPrefs;
		subtitle?: string;
		sectionId?: string;
	}

	let {
		title,
		subtitle,
		city,
		filters,
		flightsData,
		sectionId = 'flight-tickets',
		filterButtons,
		userPrefs
	}: Props = $props();

	const DEFAUL_VISIBLE_COUNT = 4;
	let visibleCount = $state<number>(DEFAUL_VISIBLE_COUNT);

	// Текущий режим фильтрации
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct' | 'transfer'>(
		(filters?.mode as 'upcoming' | 'cheapest' | 'direct' | 'transfer') || 'upcoming'
	);

	// Сырые данные рейсов (все рейсы с сервера)
	const rawFlights = $derived<EnrichedFlightTicket[]>(flightsData ? flightsData : []);

	// Отфильтрованные рейсы согласно currentMode (клиентская фильтрация)
	const flights = $derived.by(() => {
		if (rawFlights.length === 0) return [];

		const today = new SvelteDate();
		const tomorrow = new SvelteDate(today);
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
					<TicketPreviewItem ticket={flight} />
				</li>
			{/each}
		</ul>
		{#if flights.length > DEFAUL_VISIBLE_COUNT}
			<button
				onclick={() => {
					if (visibleCount >= flights.length) {
						visibleCount = DEFAUL_VISIBLE_COUNT;
					} else {
						visibleCount += DEFAUL_VISIBLE_COUNT;
					}
				}}
				class={cn(
					'inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-default',
					'transition-default border border-gray-200 font-medium',
					'bg-white hover:bg-selected-blue hover:text-accent-blue'
				)}
			>
				<span>{visibleCount >= flights.length ? 'Свернуть' : 'Показать ещё'}</span><IconChevronDown
					class={cn('text-accent-blue', visibleCount >= flights.length && 'rotate-180')}
				/>
			</button>
		{/if}
	{/if}
</Section.Root>
