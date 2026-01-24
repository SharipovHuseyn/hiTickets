<script lang="ts">
	import { browser } from '$app/environment';
	import * as Section from '$lib/components/Section';
	import { fetchFlightDirections } from '$lib/api/flights-client';
	import type { NormalizedDirection } from '$lib/api/flights';
	import { cn } from '$lib/utils';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import { IconChevronDown } from '../icons';
	import SelectorButtonGroup from '../ui/SelectorButtonGroup.svelte';

	interface Props {
		sectionId: string;
		title: string;
		subtitle?: string;
		city: any;
		userGeo:
			| {
					iataCode: string;
					city: string | null;
					country: string | null;
			  }
			| undefined;
		userPrefs:
			| {
					currency: string;
					locale: string;
			  }
			| undefined;
		filters: { mode: string } | undefined;
		flightsData: { success: boolean; data: NormalizedDirection[] } | undefined;
	}

	let { title, subtitle, city, userGeo, userPrefs, filters, flightsData, sectionId }: Props = $props();

	let visibleCount = $state<number>(10);
	let loading = $state(false);
	let error = $state<string | null>(null);

	// Текущий режим фильтрации
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct'>(
		(filters?.mode as 'upcoming' | 'cheapest' | 'direct') || 'upcoming'
	);

	// Мутабельные данные рейсов (для client-side обновлений)
	let flights = $state<NormalizedDirection[]>(
		flightsData?.success && flightsData.data ? flightsData.data : []
	);
	// Функция для переключения режимов (client-side)
	async function setMode(mode: 'upcoming' | 'cheapest' | 'direct') {
		if (!browser) return;

		// Если уже в этом режиме - ничего не делаем
		if (mode === currentMode) return;

		try {
			loading = true;
			error = null;

			// Загружаем данные с кешированием
			const result = await fetchFlightDirections({
				origin: city.iataCode, // IATA города (MOW, SPB и т.д.)
				mode,
				destination: userGeo?.iataCode || undefined
			});

			// Обновляем данные
			if (result.flights.success && result.flights.data) {
				flights = result.flights.data;
				currentMode = mode;
				visibleCount = 10; // Сброс пагинации

				// Обновляем URL без перезагрузки
				const url = new URL(window.location.href);
				url.searchParams.set('mode', mode);
				window.history.replaceState({}, '', url.toString());
			} else {
				throw new Error(result.flights.error?.message || 'Не удалось загрузить рейсы');
			}
		} catch (err) {
			console.error('[FLIGHTS] Error switching mode:', err);
			error = err instanceof Error ? err.message : 'Произошла ошибка при загрузке данных';
		} finally {
			loading = false;
		}
	}
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	<SelectorButtonGroup
		activeMode={currentMode}
		buttons={[
			{ label: 'На ближайшие даты', value: 'upcoming' },
			{ label: 'Самые дешевые', value: 'cheapest' },
			{ label: 'Прямые рейсы', value: 'direct' }
		]}
		{setMode}
	/>
	<!-- <ul class="mb-7.5 flex max-w-full justify-center gap-2.5 overflow-x-auto">
		<li>
			<button
				type="button"
				onclick={() => setMode('upcoming')}
				class={cn(
					'rounded-default transition-default px-4.5 h-10 border',
					'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
					currentMode === 'upcoming'
						? 'border-blue-stroke bg-selected-blue text-accent-blue'
						: 'border-white bg-white'
				)}>На ближайшие даты</button
			>
		</li>
		<li>
			<button
				type="button"
				onclick={() => setMode('cheapest')}
				class={cn(
					'rounded-default transition-default px-4.5 h-10 border',
					'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
					currentMode === 'cheapest'
						? 'border-blue-stroke bg-selected-blue text-accent-blue'
						: 'border-white bg-white'
				)}>Самые дешевые</button
			>
		</li>
		<li>
			<button
				type="button"
				onclick={() => setMode('direct')}
				class={cn(
					'rounded-default transition-default px-4.5 h-10 border',
					'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
					currentMode === 'direct'
						? 'border-blue-stroke bg-selected-blue text-accent-blue'
						: 'border-white bg-white'
				)}>Прямые рейсы</button
			>
		</li>
	</ul> -->

	{#if loading}
		<!-- Loading spinner -->
		<div class="flex items-center justify-center py-10">
			<div class="border-accent-blue h-12 w-12 animate-spin rounded-full border-b-2"></div>
		</div>
	{:else if error}
		<!-- Inline error -->
		<div class="rounded-default mb-5 border border-red-200 bg-red-50 px-6 py-4">
			<p class="text-center text-red-700">{error}</p>
			<button
				type="button"
				onclick={() => setMode(currentMode)}
				class="text-accent-blue mx-auto mt-3 block hover:underline"
			>
				Попробовать снова
			</button>
		</div>
	{:else if flights.length === 0}
		<p class="mb-3 text-center text-gray-500">Билеты не найдены</p>
	{:else}
		<ul class="mb-3 flex flex-col gap-3">
			{#each flights.slice(0, visibleCount) as flight (flight.id)}
				<li>
					<TicketPreviewItem
						imgUrl={flight.airline ? getAirlineLogoUrl(flight.airline.code) : ''}
						airline={flight.airline?.name || 'Неизвестная авиакомпания'}
						iataCode={flight.airline?.code || '-'}
						start={{
							city: flight.origin.name || flight.origin.code,
							airport: flight.origin.code,
							time: new Date(flight.departDate).toLocaleTimeString('ru-RU', {
								hour: '2-digit',
								minute: '2-digit'
							}),
							date: flight.departDate
						}}
						end={{
							city: flight.destination.name || flight.destination.code,
							airport: flight.destination.code,
							time: flight.arrivalDate
								? new Date(flight.arrivalDate).toLocaleTimeString('ru-RU', {
										hour: '2-digit',
										minute: '2-digit'
									})
								: '—',
							date: flight.arrivalDate || flight.departDate
						}}
						price={flight.price}
						transfers={flight.transfers}
						duration={flight.duration}
						isCheapest={flight.badges?.includes('cheapest') ?? false}
						isFastest={flight.badges?.includes('fastest') ?? false}
						isLongLayover={flight.badges?.includes('long_layover') ?? false}
						bookingUrl={flight.bookingUrl}
					/>
				</li>
			{/each}
		</ul>
		{#if flights.length > visibleCount}
			<button
				onclick={() => (visibleCount += 10)}
				disabled={loading}
				class={cn(
					'rounded-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2',
					'transition-default border border-gray-200 font-medium',
					'hover:bg-selected-blue hover:text-accent-blue',
					loading ? 'cursor-not-allowed bg-gray-100 opacity-50' : 'bg-white'
				)}
			>
				<span>Показать ещё</span><IconChevronDown />
			</button>
		{/if}
	{/if}
</Section.Root>
