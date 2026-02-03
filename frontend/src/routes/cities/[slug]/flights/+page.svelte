<script lang="ts">
	import type { NormalizedDirection } from '$lib/api/flights';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import * as Icons from '$lib/components/icons';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { buildPlaceSchema, buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import { page } from '$app/stores';
	import { anchorsButtons } from '$lib/placeholder.data';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	// Защита от null
	const city = $derived(data.city);
	const cityAirports = $derived(data.cityAirports || []);

	// Реактивные данные прямых рейсов (не обновляются при переключении mode)
	const directFlights = $derived<NormalizedDirection[]>(
		(data.directFlights as any)?.success && (data.directFlights as any).data
			? (data.directFlights as any).data
			: []
	);

	// Pagination
	let visibleCountCities = $state<number>(15);

	let cityInboundData = $derived(
		data.cityInboundData || {
			directRoutes: [],
			airlines: [],
			airportPrices: [],
			topAirlines: [],
			shortestRoute: null
		}
	);

	const popularAirlines = $derived(cityInboundData.topAirlines.map((a) => a.name).join(', ') || '');

	const breadcrumbs = [
		{ label: 'Главная', href: '/flights', current: false },
		{ label: 'Города', href: '/cities', current: false },
		{ label: data.city?.name || data.slug, href: `/cities/${data.slug}/flights`, current: true }
	];

	// SEO schemas
	const breadcrumbSchema = $derived(
		city
			? buildBreadcrumbSchema(
					[
						{ name: 'Главная', path: '/' },
						{ name: 'Авиабилеты', path: '/flights' },
						{ name: 'Города', path: '/cities' },
						{ name: city.name }
					],
					$page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const citySchema = $derived(
		city ? buildPlaceSchema(city, 'City', data.userPrefs?.locale || 'ru') : null
	);

</script>

{#if city}
	<SeoHead
		meta={{
			title: `Авиабилеты в ${city.name}`,
			description: `Авиабилеты в ${city.name}. Календарь цен, прямые рейсы, список авиакомпаний и аэропортов`
		}}
		pageGlobals={data.pageGlobals}
		locale={data.userPrefs?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(citySchema ? [{ schema: citySchema }] : [])
		]}
	/>
{/if}

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1 mb-0">
			<Section.NavGroup menuItems={anchorsButtons.cities} />
		</Section.Root>
		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={data.userGeo?.iataCode}
			destination={city?.iataCode}
			currency={data.userPrefs?.currency}
			locale={data.userPrefs?.locale}
			initialPrices={data.calendarPrices?.prices}
			initialMonth={data.calendarPrices?.month}
			title={city ? `Цены на авиабилеты в ${city.name}` : 'Цены на авиабилеты'}
		/>
		<Sections.TicketsToDirection
			sectionId="flight-tickets"
			title={city ? `Билеты на самолет на ${city.name}` : 'Билеты на самолет'}
			{city}
			userGeo={data.userGeo}
			userPrefs={data.userPrefs}
			filters={data.filters}
			flightsData={data.flights}
		/>
		<Sections.FlightsSchedule
			sectionId="flight-schedule"
			title={`Расписание самолётов в ${city.name} на сегодня и завтра`}
			subtitle={`Здесь представлено актуальное расписание рейсов в ${city.name} на сегодня и завтра. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${city.name} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
		/>
		<CondensedSectionGrid>
			<!-- City Stats Grid -->
			<Sections.StatsGrid
				sectionId="facts"
				title={`Дешевые авиабилеты в ${city.name}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${cityInboundData.directRoutes.length}`,
						subtitle: `Кол-во прямых рейсов в ${city.name}`
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${cityInboundData.airlines.length}`,
						subtitle: `Кол-во авиакомпаний летающих в ${city.name}`
					},
					{
						Icon: Icons.IconClocks45,
						title: `${cityAirports.length ?? '-'}`,
						subtitle: `Количество аэропортов ${city.name}`
					}
				]}
			/>

			<Sections.DirectFlights
				sectionId="direct-flights"
				tickets={cityInboundData.directRoutes}
				title={`Прямые рейсы в ${city.name} летают <span class="text-accent-blue">из ${cityInboundData.directRoutes.length} городов</span>`}
			/>

			<!-- Direct flights to the city -->
			<Section.Root
				className="bg-section-bg rounded-default py-11.25 px-10.5 flex flex-col items-center"
			>
				<Section.TitleGroup
					title={`Прямые рейсы в ${city.name} летают <span class="text-accent-blue">из ${cityInboundData.directRoutes.length} городов</span>`}
				/>
				{#if cityInboundData.directRoutes.length === 0}
					<p class="mb-3 text-center text-gray-500">Данные о прямых рейсах загружаются...</p>
				{:else}
					<div class="mb-5 grid w-full grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-5">
						<!-- limit visible quantity to 15 (5x3 grid) -->
						{#each cityInboundData.directRoutes.slice(0, visibleCountCities) as route (route.airportCode)}
							<div
								class="transition-default flex flex-col items-start justify-between gap-0.5 rounded-default border border-gray-200 px-7.5 py-5 hover:border-accent-blue desktop:px-[23px] desktop:py-[17px]"
							>
								<p class="text-lg font-medium tablet:text-xl desktop:text-lg">
									{route.cityName || route.airportCode}
								</p>
								<p class="text-lg text-accent-blue desktop:text-base">
									от {route.minPrice.toLocaleString('ru-RU')} ₽
								</p>
							</div>
						{/each}
					</div>
				{/if}
				{#if cityInboundData.directRoutes.length > visibleCountCities}
					<GhostButton className="self-center" onClick={() => (visibleCountCities += 10)}>
						Показать ещё ({cityInboundData.directRoutes.length - visibleCountCities})
					</GhostButton>
				{/if}
			</Section.Root>

			<!-- List of airlines flying to the city -->
			<Sections.AirlinesList
				sectionId="airlines"
				title={`В ${city.name} летает <span class="text-accent-blue">${cityInboundData.airlines.length} авиакомпаний</span>`}
				subtitle={cityInboundData.airlines.length > 0
					? `На ${city.name} можно добраться рейсами более чем ${cityInboundData.airlines.length} авиакомпаний. Среди наиболее востребованных — ${popularAirlines}. Продолжительность перелёта зависит от выбранного маршрута и пересадок. Самый короткий рейс — ${cityInboundData.shortestRoute?.duration} минут, выполняется авиакомпанией ${cityInboundData.shortestRoute?.airline.name} (${cityInboundData.shortestRoute?.airline.code}) по маршруту ${cityInboundData.shortestRoute?.origin.name} — ${cityInboundData.shortestRoute?.destination.name}.`
					: `Загрузка данных об авиакомпаниях...`}
				airlines={cityInboundData.airlines}
			/>

			<!-- Список аэропортов города -->
			<Sections.AirportsList
				sectionId="airports"
				title={city.name ? `Аэропорты ${city.name}` : 'Аэропорты'}
				airports={cityAirports}
			/>
		</CondensedSectionGrid>

		<!-- SEO блок для города -->
		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={data?.seoDataCity?.title
					? data?.seoDataCity?.title
					: `Самое интересное о городе ${city.name}`}
				content={data?.seoDataCity?.content
					? data?.seoDataCity?.content
					: `Ищете дешевые авиабилеты в ${city.name} или из ${city.name}? На нашем сайте вы найдете лучшие предложения на рейсы в ${city.name} от ведущих авиакомпаний. Сравнивайте цены, выбирайте удобные даты и бронируйте билеты онлайн быстро и просто. Планируйте свое путешествие в ${city.name} с нами и наслаждайтесь комфортным перелетом по выгодным ценам. Ищете дешевые авиабилеты в ${city.name} или из ${city.name}? На нашем сайте вы найдете лучшие предложения на рейсы в ${city.name} от ведущих авиакомпаний. Сравнивайте цены, выбирайте удобные даты и бронируйте билеты онлайн быстро и просто. Планируйте свое путешествие в ${city.name} с нами и наслаждайтесь комфортным перелетом по выгодным ценам.`}
				imgUrl={data?.seoDataCity?.imgUrl
					? data?.seoDataCity?.imgUrl
					: 'https://www.sourcesplash.com/i/random?q=city'}
				imgAlt={data?.seoDataCity?.imgAlt
					? data?.seoDataCity?.imgAlt
					: `Авиабилеты в ${city.name} и из ${city.name}`}
			></PictureSeoBlock>
		</Section.Root>
		<!-- Меню навигации по маршрутам -->
		<Sections.FlightsNavigationMenu navigationData={data.flightNavigation} />
		<!-- Хлебные крошки -->
		<Sections.Breadcrumbs items={breadcrumbs} />
	</MainRoot>
</svelte:boundary>

<!-- 
			Direct Flights FROM the city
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
-->
