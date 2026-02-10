<script lang="ts">
	import { page } from '$app/state';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import * as Icons from '$lib/components/icons';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { buildBreadcrumbSchema, buildPlaceSchema } from '$lib/utils/schema-builders';
	import type { PageProps } from './$types';

	// Type for the new unified response
	interface CityPageData {
		meta: {
			locale: string;
			currency: string;
			cacheStatus: string;
			origin?: string;
			isExplicitOrigin?: boolean;
		};
		pageData: any;
		pageGlobalData: any;
		facts: {
			directFlightsToCity: number;
			citiesToCity: number;
			airportsCount: number;
		};
		directFlightsToCity: Array<{
			cityName: string;
			iataCode: string;
			minPrice: number;
		}>;
		airports: Array<{
			name: string;
			iataCode: string;
			minPrice: number | null;
		}>;
		flights: {
			nearestDates: any[];
			cheapest: any[];
			direct: any[];
		} | null;
		aggregatedFlightsByDayOfWeek: any[] | null;
		airlines: string[] | null;
		calendar: any[] | null;
		userGeo: {
			success: boolean;
			message?: string;
			origin?: string;
		};
	}

	const { data }: { data: CityPageData } = $props();

	// City info from unified endpoint
	const city = $derived(data.pageData || null);
	const cityName = $derived(city?.name || '');
	const cityIataCode = $derived(city?.iataCode || '');
	
	// Facts
	const facts = $derived(data.facts || {});
	
	// User geo
	const userGeo = $derived(data.userGeo || { success: false });
	const hasOrigin = $derived(userGeo.success === true);

	// Map directFlightsToCity from API format to component format
	const directRoutes = $derived(
		(data.directFlightsToCity || []).map((city: any) => ({
			cityCode: city.iataCode,
			cityName: city.cityName,
			airportCode: city.iataCode,
			airportName: null,
			minPrice: city.minPrice
		}))
	);

	// Map airports - add slug for component compatibility
	const airports = $derived(
		(data.airports || []).map((airport: any) => ({
			iataCode: airport.iataCode,
			name: airport.name,
			minPrice: airport.minPrice,
			slug: airport.iataCode.toLowerCase() // Generate slug from IATA code
		}))
	);

	// Get airlines - just map codes to { code, name } format
	const airlines = $derived(
		(data.airlines || []).map((code: string) => ({
			code,
			name: null // Will be enriched on client if needed
		}))
	);

	// Flights data for TicketsToDirection - combine all classified flights
	const allFlights = $derived(() => {
		if (!hasOrigin || !data.flights) {
			return { success: false, data: [] };
		}
		
		const classified = data.flights;
		// Combine all categories for display
		const combinedFlights = [
			...(classified.nearestDates || []),
			...(classified.cheapest || []),
			...(classified.direct || [])
		];
		
		return { success: true, data: combinedFlights };
	});

	// Calendar data
	const calendarData = $derived(data.calendar || { data: [], meta: {}, stats: { minPrice: 0, maxPrice: 0 } });

	// Aggregated flights for schedule
	const aggregatedFlights = $derived(data.aggregatedFlightsByDayOfWeek || []);

	// Top airlines for description (take first 3)
	const popularAirlines = $derived(
		airlines.slice(0, 3).map((a: any) => a.name || a.code).join(', ')
	);

	// Breadcrumbs - must be $derived to capture reactive values
	const breadcrumbs = $derived([
		{ label: 'Главная', href: '/flights', current: false },
		{ label: 'Города', href: '/cities', current: false },
		{ label: cityName, href: `/cities/${city?.slug || cityIataCode.toLowerCase()}/flights`, current: true }
	]);

	// SEO schemas
	const breadcrumbSchema = $derived(
		city
			? buildBreadcrumbSchema(
					[
						{ name: 'Главная', path: '/' },
						{ name: 'Авиабилеты', path: '/flights' },
						{ name: 'Города', path: '/cities' },
						{ name: cityName }
					],
					page.url.origin,
					data.meta?.locale || 'ru'
				)
			: null
	);

	const citySchema = $derived(
		city ? buildPlaceSchema(city, 'City', data.meta?.locale || 'ru') : null
	);
</script>

{#if city}
	<SeoHead
		meta={{
			title: `Авиабилеты в ${cityName}`,
			description: `Авиабилеты в ${cityName}. Календарь цен, прямые рейсы, список авиакомпаний и аэропортов`
		}}
		siteGlobals={data.pageGlobalData}
		locale={data.meta?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(citySchema ? [{ schema: citySchema }] : [])
		]}
	/>
{/if}

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1 mb-0">
			<Section.NavGroup menuItems={data.pageData?.anchors || []} />
		</Section.Root>

		{#if !hasOrigin}
			<div class="alert alert-warning mb-5 p-5 bg-yellow-50 border border-yellow-200 rounded-default">
				<p class="text-base">{data.userGeo?.message || 'Не удалось определить ваше местоположение'}</p>
			</div>
		{/if}

		<!-- Origin-dependent blocks - show only if user geo detected -->
		{#if hasOrigin}
			<Sections.TicketsCalendar
				sectionId="price-calendar"
				origin={data.userGeo?.origin || data.meta?.origin || ''}
				destination={cityIataCode}
				currency={data.meta?.currency}
				locale={data.meta?.locale as 'ru' | 'en' | undefined}
				title={cityName ? `Цены на авиабилеты в ${cityName}` : 'Цены на авиабилеты'}
				flightsData={calendarData}
			/>
			<Sections.TicketsToDirection
				sectionId="flight-tickets"
				title={cityName ? `Билеты на самолет в ${cityName}` : 'Билеты на самолет'}
				city={city}
				userGeo={{ iataCode: data.userGeo?.origin || data.meta?.origin || '', city: null, country: null }}
				userPrefs={{ currency: data.meta?.currency || 'RUB', locale: data.meta?.locale || 'ru' }}
				filters={{ mode: 'upcoming' }}
				flightsData={allFlights()}
			/>
			<Sections.FlightsSchedule
				sectionId="flight-schedule"
				title={`Расписание самолётов в ${cityName} на сегодня и завтра`}
				subtitle={`Здесь представлено актуальное расписание рейсов в ${cityName} на сегодня и завтра. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку.`}
			/>
		{/if}

		<!-- Always-visible blocks (not dependent on origin) -->
		<CondensedSectionGrid>
			<!-- City Stats Grid -->
			<Sections.StatsGrid
				sectionId="facts"
				title={`Дешевые авиабилеты в ${cityName}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${facts.directFlightsToCity || 0}`,
						subtitle: `Кол-во прямых рейсов в ${cityName}`
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${facts.citiesToCity || 0}`,
						subtitle: `Кол-во городов с прямыми рейсами в ${cityName}`
					},
					{
						Icon: Icons.IconClocks45,
						title: `${facts.airportsCount || 0}`,
						subtitle: `Количество аэропортов ${cityName}`
					}
				]}
			/>

			<!-- Direct flights to the city -->
			<Sections.CitiesList
				title={`Прямые рейсы в ${cityName} летают <span class="text-accent-blue">из ${directRoutes.length} городов</span>`}
				cities={directRoutes}
			/>

			<!-- List of airlines flying to the city -->
			{#if hasOrigin && airlines.length > 0}
				<Sections.AirlinesList
					sectionId="airlines"
					title={`В ${cityName} летает <span class="text-accent-blue">${airlines.length} авиакомпаний</span>`}
					subtitle={airlines.length > 0 && popularAirlines
						? `На ${cityName} можно добраться рейсами более чем ${airlines.length} авиакомпаний. Среди наиболее востребованных — ${popularAirlines}.`
						: `Загрузка данных об авиакомпаниях...`}
					airlines={airlines}
				/>
			{/if}

			<!-- Список аэропортов города -->
			<Sections.AirportsList
				sectionId="airports"
				title={cityName ? `Аэропорты ${cityName}` : 'Аэропорты'}
				airports={airports as any}
			/>
		</CondensedSectionGrid>

		<!-- SEO блок для города -->
		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={data.pageData?.seoBlock?.title || `Самое интересное о городе ${cityName}`}
				content={data.pageData?.seoBlock?.content || `Ищете дешевые авиабилеты в ${cityName} или из ${cityName}? На нашем сайте вы найдете лучшие предложения на рейсы в ${cityName} от ведущих авиакомпаний.`}
				imgUrl={data.pageData?.seoBlock?.imgUrl || 'https://www.sourcesplash.com/i/random?q=city'}
				imgAlt={data.pageData?.seoBlock?.imgAlt || `Авиабилеты в ${cityName} и из ${cityName}`}
			/>
		</Section.Root>

		<!-- Меню навигации по маршрутам -->
		{#if data.pageGlobalData?.flightNavigation}
			<Sections.FlightsNavigationMenu navigationData={data.pageGlobalData.flightNavigation} />
		{/if}

		<!-- Хлебные крошки -->
		<Sections.Breadcrumbs items={breadcrumbs} />
	</MainRoot>
</svelte:boundary>
