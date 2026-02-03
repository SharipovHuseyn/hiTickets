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
	import { page } from '$app/state';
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
						{ name: city?.name }
					],
					page.url.origin,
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
			title: `Авиабилеты в ${city?.name}`,
			description: `Авиабилеты в ${city?.name}. Календарь цен, прямые рейсы, список авиакомпаний и аэропортов`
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
			title={city ? `Цены на авиабилеты в ${city?.name}` : 'Цены на авиабилеты'}
		/>
		<Sections.TicketsToDirection
			sectionId="flight-tickets"
			title={city ? `Билеты на самолет на ${city?.name}` : 'Билеты на самолет'}
			{city}
			userGeo={data.userGeo}
			userPrefs={data.userPrefs}
			filters={data.filters}
			flightsData={data.flights}
		/>
		<Sections.FlightsSchedule
			sectionId="flight-schedule"
			title={`Расписание самолётов в ${city?.name} на сегодня и завтра`}
			subtitle={`Здесь представлено актуальное расписание рейсов в ${city?.name} на сегодня и завтра. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${city?.name} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
		/>
		<CondensedSectionGrid>
			<!-- City Stats Grid -->
			<Sections.StatsGrid
				sectionId="facts"
				title={`Дешевые авиабилеты в ${city?.name}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${cityInboundData.directRoutes.length}`,
						subtitle: `Кол-во прямых рейсов в ${city?.name}`
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${cityInboundData.airlines.length}`,
						subtitle: `Кол-во авиакомпаний летающих в ${city?.name}`
					},
					{
						Icon: Icons.IconClocks45,
						title: `${cityAirports.length ?? '-'}`,
						subtitle: `Количество аэропортов ${city?.name}`
					}
				]}
			/>

			<!-- Direct flights to the city -->
			<Sections.CitiesList
				title={`Прямые рейсы в ${city?.name} летают <span class="text-accent-blue">из ${cityInboundData.directRoutes.length} городов</span>`}
				cities={cityInboundData.directRoutes}
			/>

			<!-- List of airlines flying to the city -->
			<Sections.AirlinesList
				sectionId="airlines"
				title={`В ${city?.name} летает <span class="text-accent-blue">${cityInboundData.airlines.length} авиакомпаний</span>`}
				subtitle={cityInboundData.airlines.length > 0
					? `На ${city?.name} можно добраться рейсами более чем ${cityInboundData.airlines.length} авиакомпаний. Среди наиболее востребованных — ${popularAirlines}. Продолжительность перелёта зависит от выбранного маршрута и пересадок. Самый короткий рейс — ${cityInboundData.shortestRoute?.duration} минут, выполняется авиакомпанией ${cityInboundData.shortestRoute?.airline.name} (${cityInboundData.shortestRoute?.airline.code}) по маршруту ${cityInboundData.shortestRoute?.origin.name} — ${cityInboundData.shortestRoute?.destination.name}.`
					: `Загрузка данных об авиакомпаниях...`}
				airlines={cityInboundData.airlines}
			/>

			<!-- Список аэропортов города -->
			<Sections.AirportsList
				sectionId="airports"
				title={city?.name ? `Аэропорты ${city?.name}` : 'Аэропорты'}
				airports={cityAirports}
			/>
		</CondensedSectionGrid>

		<!-- SEO блок для города -->
		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={data?.seoDataCity?.title
					? data?.seoDataCity?.title
					: `Самое интересное о городе ${city?.name}`}
				content={data?.seoDataCity?.content
					? data?.seoDataCity?.content
					: `Ищете дешевые авиабилеты в ${city?.name} или из ${city?.name}? На нашем сайте вы найдете лучшие предложения на рейсы в ${city?.name} от ведущих авиакомпаний. Сравнивайте цены, выбирайте удобные даты и бронируйте билеты онлайн быстро и просто. Планируйте свое путешествие в ${city?.name} с нами и наслаждайтесь комфортным перелетом по выгодным ценам. Ищете дешевые авиабилеты в ${city?.name} или из ${city?.name}? На нашем сайте вы найдете лучшие предложения на рейсы в ${city?.name} от ведущих авиакомпаний. Сравнивайте цены, выбирайте удобные даты и бронируйте билеты онлайн быстро и просто. Планируйте свое путешествие в ${city?.name} с нами и наслаждайтесь комфортным перелетом по выгодным ценам.`}
				imgUrl={data?.seoDataCity?.imgUrl
					? data?.seoDataCity?.imgUrl
					: 'https://www.sourcesplash.com/i/random?q=city'}
				imgAlt={data?.seoDataCity?.imgAlt
					? data?.seoDataCity?.imgAlt
					: `Авиабилеты в ${city?.name} и из ${city?.name}`}
			></PictureSeoBlock>
		</Section.Root>
		<!-- Меню навигации по маршрутам -->
		<Sections.FlightsNavigationMenu navigationData={data.flightNavigation} />
		<!-- Хлебные крошки -->
		<Sections.Breadcrumbs items={breadcrumbs} />
	</MainRoot>
</svelte:boundary>
