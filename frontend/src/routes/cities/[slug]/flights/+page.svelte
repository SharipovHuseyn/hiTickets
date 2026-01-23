<script lang="ts">
	import type { NormalizedDirection } from '$lib/api/flights';
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import * as Icons from '$lib/components/icons';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import AirportStatsGrid from '$lib/components/StatsGrid/AirportStatsGrid.svelte';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import {
		airlines,
		airports,
		anchorsButtons,
		cities,
		countries,
		routes
	} from '$lib/placeholder.data';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();
	const flightNavItems = [countries, cities, airlines, airports, routes];

	// Защита от null
	const slug = $derived(data.slug);
	const city = $derived(data.city);
	const cityAirports = $derived(data.cityAirports || []);

	// Данные о рейсах В город
	const cityInboundData = $derived(
		data.cityInboundData || {
			directRoutes: [],
			airlines: [],
			airportPrices: []
		}
	);

	// Реактивные данные прямых рейсов (не обновляются при переключении mode)
	const directFlights = $derived<NormalizedDirection[]>(
		(data.directFlights as any)?.success && (data.directFlights as any).data
			? (data.directFlights as any).data
			: []
	);

	// Pagination
	let visibleCount = $state<number>(10);
	let directFlightsVisibleCount = $state<number>(10);

	const breadcrumbs = [
		{ label: 'Главная', href: '/flights', current: false },
		{ label: 'Города', href: '/cities', current: false },
		{ label: data.city?.name || data.slug, href: `/cities/${data.slug}/flights`, current: true }
	];
</script>

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1 mb-0">
			<Section.NavGroup menuItems={anchorsButtons.cities} />
		</Section.Root>
		<Sections.TicketsCalendar
			prices={[]}
			title={city ? `Цены на авиабилеты в ${city.name}` : 'Цены на авиабилеты'}
		/>
		<Sections.TicketsToDirection
			title={city ? `Билеты на самолет на ${city.name}` : 'Билеты на самолет'}
			{city}
			userGeo={data.userGeo}
			userPrefs={data.userPrefs}
			filters={data.filters}
			flightsData={data.flights}
		/>
		{#if city}
			<Sections.FlightsSchedule
				title={`Расписание самолётов в ${city.name} на сегодня и завтра`}
				subtitle={`Здесь представлено актуальное расписание рейсов в ${city.name} на сегодня и завтра. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${city.name} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
			/>
		{/if}
		<CondensedSectionGrid>

			<!-- City Stats Grid -->
			<Sections.StatsGrid
				title={`Дешевые авиабилеты в ${city.name}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${cityInboundData.directRoutes.length}`,
						subtitle: 'Прямых рейсов в город'
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${directFlights.length}`,
						subtitle: 'Прямых рейсов из города'
					},
					{
						Icon: Icons.IconClocks45,
						title: `${cityAirports.length ?? '-'}`,
						subtitle: `Количество аэропортов в городе ${city.name}`
					}
				]}
			/>

	
			<!-- Direct flights to the city -->
			<Section.Root className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
				<Section.TitleGroup
					title={`Прямые рейсы в ${city.name} летают <span class="text-accent-blue">из ${directFlights.length} городов</span>`}
					subtitle={`Минимальные цены на прямые рейсы в ${city.name} из популярных городов`}
					className="mb-7.5"
				/>
				{#if cityInboundData.directRoutes.length === 0}
					<p class="mb-3 text-center text-gray-500">Данные о прямых рейсах загружаются...</p>
				{:else}
					<div class="tablet:grid-cols-2 mb-5 grid w-full grid-cols-1 gap-4">
						{#each cityInboundData.directRoutes as route (route.airportCode)}
							<div
								class="rounded-default hover:border-accent-blue transition-default border border-gray-200 p-4"
							>
								<div class="flex items-center justify-between">
									<div class="flex-1">
										<p class="mb-1 text-base font-semibold">
											{route.cityName || route.airportCode}
										</p>
										<p class="text-sm text-gray-500">{route.airportCode}</p>
									</div>
									<div class="text-right">
										<p class="mb-1 text-sm text-gray-500">от</p>
										<p class="text-accent-blue text-lg font-bold">
											{route.minPrice.toLocaleString('ru-RU')} ₽
										</p>
									</div>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</Section.Root>

				<!-- List of aircompanies flying to the city -->
			<Section.Root className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
				<Section.TitleGroup
					title={`В ${city.name} летает ${cityInboundData.airlines.length} авиакомпаний`}
					subtitle={cityInboundData.airlines.length > 0
						? `Долететь в ${city.name} можно на рейсах ${cityInboundData.airlines.length} авиакомпаний с прямым сообщением из разных городов.`
						: `Загрузка данных об авиакомпаниях...`}
					className="mb-7.5"
				/>
				{#if cityInboundData.airlines.length === 0}
					<p class="mb-3 text-center text-gray-500">Данные загружаются...</p>
				{:else}
					<div class="mb-7.5 grid grid-cols-5 gap-4">
						{#each cityInboundData.airlines.slice(0, visibleCount) as airline (airline.code)}
							<AirlineItem
								href={`/airlines/${airline.code}/flights`}
								name={airline.name || airline.code}
								code={airline.code}
							/>
						{/each}
					</div>
					{#if cityInboundData.airlines.length > visibleCount}
						<GhostButton className="self-center" onClick={() => (visibleCount += 10)}>
							Показать ещё ({cityInboundData.airlines.length - visibleCount})
						</GhostButton>
					{/if}
				{/if}
			</Section.Root>

			<!-- Direct Flights FROM the city -->
			<Section.Root className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
				<Section.TitleGroup
					title={`Прямые рейсы в ${city.name} летают из ${directFlights.length} городов`}
					className="mb-7.5"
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

		<!-- Список аэропортов города -->
		{#if cityAirports.length > 0}
			<Section.Root>
				<Section.TitleGroup title={`Аэропорты ${city?.name || ''}`} className="mb-5" />
				<div class="tablet:grid-cols-2 desktop:grid-cols-3 grid grid-cols-1 gap-4">
					{#each cityAirports as airport}
						<a
							href={`/airports/${airport.slug}`}
							class="rounded-default hover:border-accent-blue transition-default border border-gray-200 bg-white p-5"
						>
							<h4 class="mb-2 text-lg font-semibold">{airport.name}</h4>
							<p class="text-sm text-gray-500">IATA: {airport.iataCode}</p>
						</a>
					{/each}
				</div>
			</Section.Root>
		{/if}

		<!-- SEO блок для города -->
		<!-- Меню навигации по маршрутам -->
		<Sections.FlightsNavigationMenu menuData={flightNavItems} />
		<!-- Хлебные крошки -->
		<Sections.Breadcrumbs items={breadcrumbs} />
	</MainRoot>
</svelte:boundary>

<!-- {#if city}
			<Section.Root>
				<h3 class="text-22 tablet:text-23 desktop:text-29 mb-5 text-center">
					Авиабилеты из {city.name} ({city.iataCode})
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
					<div class="flex items-center justify-center py-10">
						<div class="border-accent-blue h-12 w-12 animate-spin rounded-full border-b-2"></div>
					</div>
				{:else if error}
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
		{/if} -->
