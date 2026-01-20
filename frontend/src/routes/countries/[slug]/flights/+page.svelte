<script lang="ts">
	import { browser } from '$app/environment';
	import type { NormalizedDirection } from '$lib/api/flights';
	import { fetchFlightDirections } from '$lib/api/flights-client';
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Section from '$lib/components/Section';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import TicketsPriceCalendar from '$lib/components/TicketsPriceCalendar.svelte';
	import { airlines, airports, anchorsButtons, cities, countries, routes } from '$lib/placeholder.data';
	import { cn } from '$lib/utils';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();
	const flightNavItems = [countries, cities, airlines, airports, routes];

	// Защита от null
	const slug = $derived(data.slug);
	const country = $derived(data.country);
	const countryCities = $derived(data.countryCities || []);

	// Мутабельные данные рейсов (для client-side обновлений)
	let flights = $state<NormalizedDirection[]>(
		(data.flights as any)?.success && (data.flights as any).data ? (data.flights as any).data : []
	);

	// Реактивные данные прямых рейсов (не обновляются при переключении mode)
	const directFlights = $derived<NormalizedDirection[]>(
		(data.directFlights as any)?.success && (data.directFlights as any).data
			? (data.directFlights as any).data
			: []
	);

	// Текущий режим фильтрации
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct'>(
		(data.filters?.mode as 'upcoming' | 'cheapest' | 'direct') || 'upcoming'
	);

	// Pagination
	let visibleCount = $state<number>(10);
	let directFlightsVisibleCount = $state<number>(10);

	// Loading и error состояния
	let loading = $state(false);
	let error = $state<string | null>(null);

	// Функция для переключения режимов (client-side)
	async function setMode(mode: 'upcoming' | 'cheapest' | 'direct') {
		if (!country || !browser) return;

		// Если уже в этом режиме - ничего не делаем
		if (mode === currentMode) return;

		try {
			loading = true;
			error = null;

			// Загружаем данные с кешированием
			const result = await fetchFlightDirections({
				origin: country.isoCode, // IATA код страны (RU, US и т.д.)
				mode,
				destination: typeof data.userGeo === 'string' ? data.userGeo : undefined, // Ensure destination is a valid string
				limit: 10,
				currency: data.userPrefs?.currency,
				locale: data.userPrefs?.locale,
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

	// Fallback для no-JS: обычные ссылки
	function getFallbackHref(mode: 'upcoming' | 'cheapest' | 'direct'): string {
		const url = new URL(window.location.href);
		url.searchParams.set('mode', mode);
		return url.toString();
	}
</script>

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1">
			<Section.NavGroup menuItems={anchorsButtons.countries} />
			{#if country}
				<Section.TitleGroup classDiv="mb-10 mx-auto" title={`Цены на авиабилеты в ${country.name}`} />
			{/if}
		</Section.Root>
		<Section.Root>
			<TicketsPriceCalendar monthName={''}></TicketsPriceCalendar>
		</Section.Root>
		{#if country}
			<Section.Root>
				<h3 class="text-22 tablet:text-23 desktop:text-29 mb-5 text-center">
					Авиабилеты из {country.name} ({country.isoCode})
					{#if data.userGeo}
						в {data.userGeo}
					{/if}
				</h3>
				<ul class="mb-7.5 flex max-w-full justify-center gap-2.5 overflow-x-auto">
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
				</ul>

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
		{/if}
		{#if country && countryCities.length > 0}
			<CondensedSectionGrid>
				<Section.Root className="bg-white rounded-default px-11.25 py-10">
					<Section.TitleGroup title={`Страна ${country.name} (${country.isoCode})`} classTitle="mb-5" />
					<div class="space-y-3">
						<p class="text-gray-700">Код страны: <strong>{country.isoCode}</strong></p>
						<p class="text-gray-700">Городов: <strong>{countryCities.length}</strong></p>
					</div>
				</Section.Root>
				<Section.Root className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
					<Section.TitleGroup
						title={`36 авиакомпаний, летающие из ${country.name} (${country.isoCode})`}
						subTitle={`Долететь из ${country.name} можно на рейсах более 36 авиакомпаний. Среди ведущих перевозчиков с прямым сообщением выделяются: Аэрофлот, Победа, Turkish Airlines и другие. Самый короткий перелёт по маршруту Череповец – Москва выполняет авиакомпания Аэрофлот, рейс D2 151. Самолёт Bombardier CRJ200 преодолевает расстояние между аэропортами примерно за 00:50 мин.`}
						classContainer="mb-7.5"
					/>
					<div class="mb-7.5 grid grid-cols-5 gap-4">
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
						<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					</div>
					<GhostButton className="self-center" onClick={() => (visibleCount += 5)}>
						Все авиакомпании
					</GhostButton>
				</Section.Root>
				<Section.Root className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
					<Section.TitleGroup
						title={`Прямые рейсы из ${country.name} (${directFlights.length} рейсов)`}
						classContainer="mb-7.5"
					/>
					{#if directFlights.length === 0}
						<p class="mb-3 text-center text-gray-500">Прямые рейсы не найдены</p>
					{:else}
						<div class="mb-7.5 grid w-full grid-cols-1 gap-4">
							{#each directFlights.slice(0, directFlightsVisibleCount) as flight (flight.id)}
								<TicketPreviewItem
									variant="bordered"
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
							{/each}
						</div>
						{#if directFlights.length > directFlightsVisibleCount}
							<button
								onclick={() => (directFlightsVisibleCount += 10)}
								class="rounded-default hover:bg-selected-blue hover:text-accent-blue transition-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 border border-gray-200 bg-white font-medium"
							>
								<span>Показать ещё</span><IconChevronDown />
							</button>
						{/if}
					{/if}
				</Section.Root>
			</CondensedSectionGrid>
		{/if}

		<!-- Список городов страны -->
		{#if countryCities.length > 0}
			<Section.Root>
				<Section.TitleGroup title={`Города ${country?.name || ''}`} classContainer="mb-5" />
				<div class="tablet:grid-cols-2 desktop:grid-cols-3 grid grid-cols-1 gap-4">
					{#each countryCities as city}
						<a
							href={`/cities/${city.slug}`}
							class="rounded-default hover:border-accent-blue transition-default border border-gray-200 bg-white p-5"
						>
							<h4 class="mb-2 text-lg font-semibold">{city.name}</h4>
							<p class="text-sm text-gray-500">IATA: {city.iataCode}</p>
						</a>
					{/each}
				</div>
			</Section.Root>
		{/if}

		<!-- SEO блок для страны -->
		<Section.Root>
			<FlightsNavigationBlock menuData={flightNavItems} />
		</Section.Root>
		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Страны', href: '/countries', current: false },
					{ label: country?.name || slug, href: `/countries/${slug}/flights`, current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
