<script lang="ts">
	import { page } from '$app/state';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import * as Icons from '$lib/components/icons';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { anchorsButtons } from '$lib/placeholder.data';
	import type { CmsLocale } from '$lib/server/cms/locale-types';
	import { buildBreadcrumbSchema, buildPlaceSchema } from '$lib/utils/schema-builders';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	// City info from unified endpoint
	const city = $derived(data.pageData || null);
	const cityName = $derived(city?.name || '');
	const cityIataCode = $derived(city?.iataCode || '');

	// Facts
	const facts = $derived((data.pageData as any)?.statistics || {});

	// User geo
	const userGeo = $derived(data.userGeo || null);
	const hasOrigin = $derived(Boolean(data.meta?.origin || userGeo?.iataCode));

	// Get airlines - just map codes to { code, name } format
	const airlines = $derived(data.airlines || []);

	// Flights data for TicketsToDirection - pass raw array for client-side filtering
	const allFlights = $derived(() => {
		if (!hasOrigin || !data.flights) {
			return { success: false, data: [] };
		}

		return { success: true, data: data.flights };
	});

	// Calendar data
	const calendarData = $derived(
		data.calendar || {
			data: [],
			meta: {},
			stats: {
				minPrice: 0,
				maxPrice: 0,
				avgPrice: 0,
				daysWithPrices: 0,
				groupBy: 'departure_at'
			}
		}
	);

	// Top airlines for description (take first 3)
	const popularAirlines = $derived(
		airlines
			.slice(0, 3)
			.map((a: any) => a.name || a.iataCode)
			.join(', ')
	);

	// Breadcrumbs - must be $derived to capture reactive values
	const breadcrumbs = $derived([
		{ label: 'Главная', href: '/flights', current: false },
		{ label: 'Города', href: '/cities', current: false },
		{
			label: cityName,
			href: `/cities/${city?.slug || cityIataCode.toLowerCase()}/flights`,
			current: true
		}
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
		city
			? buildPlaceSchema(
					city as import('$lib/server/cms/payload-types').City,
					'City',
					data.meta?.locale || 'ru'
				)
			: null
	);
</script>

{#if city}
	<SeoHead
		meta={{
			title: `Авиабилеты в ${cityName}`,
			description: `Авиабилеты в ${cityName}. Календарь цен, прямые рейсы, список авиакомпаний и аэропортов`
		}}
		siteGlobals={data.siteGlobals || data.pageGlobalData}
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
			<Section.NavGroup menuItems={anchorsButtons.cities} />
		</Section.Root>

		{#if !hasOrigin}
			<div
				class="alert alert-warning mb-5 rounded-default border border-yellow-200 bg-yellow-50 p-5"
			>
				<p class="text-base">Не удалось определить ваше местоположение</p>
			</div>
		{/if}

		<!-- Календарь рейсов -->
		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={data.meta?.origin || userGeo?.iataCode || ''}
			destination={cityIataCode}
			currency={data.meta?.currency}
			locale={data.meta?.locale as CmsLocale | undefined}
			title={cityName ? `Цены на авиабилеты в ${cityName}` : 'Цены на авиабилеты'}
			flightsData={calendarData}
		/>

		<!-- Рейсы в город -->
		<Sections.FlightsTickets
			sectionId="flight-tickets"
			title={cityName ? `Билеты на самолет в ${cityName}` : 'Билеты на самолет'}
			{city}
			userPrefs={{ currency: data.meta?.currency || 'RUB', locale: data.meta?.locale || 'ru' }}
			filters={{ mode: 'upcoming' }}
			filterButtons={[
				{ label: 'Ближайшие даты', value: 'upcoming' },
				{ label: 'Самые дешевые', value: 'cheapest' },
				{ label: 'Прямые рейсы', value: 'direct' }
			]}
			flightsData={allFlights().data as any}
		/>

		<!-- Рейсы с расписанием с указанием дня недели -->
		<Sections.FlightsSchedule
			flights={data.aggregatedFlightsByDayOfWeek}
			sectionId="flight-schedule"
			title={`Расписание самолётов в ${cityName} на сегодня и завтра`}
			subtitle={`Здесь представлено актуальное расписание рейсов в ${cityName} на сегодня и завтра. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку.`}
		/>

		<CondensedSectionGrid>
			<!-- Факты о городе -->
			<Sections.Facts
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

			<!-- Прямые рейсы в город -->
			<!-- {JSON.stringify(directRoutes)} --- IGNORE --- -->
			<Sections.CitiesList
				title={`Прямые рейсы в ${cityName} летают <span class="text-accent-blue">из ${data.directFlightsToCity.length} городов</span>`}
				cities={data.directFlightsToCity}
			/>
			<!-- Список авиакомпаний летающих в город -->
			<Sections.AirlinesList
				sectionId="airlines"
				title={`В ${cityName} летает <span class="text-accent-blue">${airlines.length} авиакомпаний</span>`}
				subtitle={data.airlines.length > 0 && popularAirlines
					? `На ${cityName} можно добраться рейсами более чем ${data.airlines.length} авиакомпаний. Среди наиболее востребованных — ${popularAirlines}.`
					: `Загрузка данных об авиакомпаниях...`}
				airlines={data.airlines}
			/>

			<!-- Список аэропортов города -->
			<Sections.AirportsList
				sectionId="airports"
				title={cityName ? `Аэропорты ${cityName}` : 'Аэропорты'}
				airports={data.airports}
			/>
		</CondensedSectionGrid>

		<!-- SEO блок для города -->
		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={data.pageData?.about?.title || `Самое интересное о городе ${cityName}`}
				content={(data.pageData as any)?.about?.descriptionHtml ||
					`Ищете дешевые авиабилеты в ${cityName} или из ${cityName}? На нашем сайте вы найдете лучшие предложения на рейсы в ${cityName} от ведущих авиакомпаний.`}
				imgUrl={'https://www.sourcesplash.com/i/random?q=city'}
				imgAlt={`Авиабилеты в ${cityName} и из ${cityName}`}
			/>
		</Section.Root>

		<!-- Меню навигации по маршрутам -->
		<Section.Root>
			<FlightsNavigationBlock navigationData={page.data.flightNavigation} />
		</Section.Root>

		<!-- Хлебные крошки -->
		<Sections.Breadcrumbs
			items={[
				{ label: 'Главная', href: '/', current: false },
				{ label: 'Города', href: '/cities', current: false },
				{ label: cityName, current: true }
			]}
		/>
	</MainRoot>
</svelte:boundary>
