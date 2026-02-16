<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import type { NormalizedDirection } from '$lib/server/cms/flights-types';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import * as Icons from '$lib/components/icons';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { anchorsButtons } from '$lib/placeholder.data';
	import { buildBreadcrumbSchema, buildPlaceSchema } from '$lib/utils/schema-builders';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	// Защита от null и type assertion для новых полей
	const pageData = $derived(data as any);
	const slug = $derived(pageData.slug);
	const country = $derived(pageData.country);
	const facts = $derived(country?.statistics || {});
	const _refs = $derived(
		pageData._refs || { countries: {}, cities: {}, airports: {}, airlines: {} }
	);

	// Flights enriched via _refs in +page.server.ts (RAW → EnrichedEntity objects)
	// Backend returns RAW NormalizedFlight[], frontend adapters convert to NormalizedDirection[]
	const flights = $derived(pageData.flights || []);

	// Hybrid Enrichment для DirectFlights и Airports (в компоненте)
	const adaptedDirectFlights = $derived(
		pageData.directFlightsToCountry && pageData._refs
			? pageData.directFlightsToCountry.map((item: any) => ({
				iataCode: item.iataCode,
				name: pageData._refs?.cities?.[item.iataCode] || item.iataCode,
				slug: (item.iataCode || '').toLowerCase(),
				minPrice: item.minPrice
			  }))
			: []
	);

	const adaptedDirectRoutes = $derived(
		pageData.directFlightsToCountry && pageData._refs
			? pageData.directFlightsToCountry.map((item: any) => ({
				iataCode: item.iataCode,
				name: pageData._refs?.cities?.[item.iataCode] || item.iataCode,
				slug: (item.iataCode || '').toLowerCase(),
				minPrice: item.minPrice
			  }))
			: []
	);

	const adaptedAirports = $derived(
		pageData.airports && pageData._refs
			? pageData.airports.map((item: any) => ({
				iataCode: item.iataCode,
				name: pageData._refs?.airports?.[item.iataCode] || item.iataCode,
				slug: (item.iataCode || '').toLowerCase(),
				minPrice: item.minPrice
			  }))
			: []
	);

	// Capital city для компонентов (из country data)
	const capitalCity = $derived(
		country?.geography?.capital && typeof country.geography.capital === 'object'
			? {
					name: (country.geography.capital as any).name || '',
					iataCode: (country.geography.capital as any).iataCode || ''
				}
			: null
	);

	// Текущий режим фильтрации (для client-side фильтрации)
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct'>('upcoming');

	// SEO schemas
	const breadcrumbSchema = $derived(
		country
			? buildBreadcrumbSchema(
					[
						{ name: 'Главная', path: '/' },
						{ name: 'Авиабилеты', path: '/flights' },
						{ name: 'Страны', path: '/countries' },
						{ name: country.name }
					],
					page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const countrySchema = $derived(
		country ? buildPlaceSchema(country, 'Country', data.userPrefs?.locale || 'ru') : null
	);
</script>

{#if country}
	<SeoHead
		meta={{
			title: `Авиабилеты в ${country.name}`,
			description: `Авиабилеты в ${country.name}. Календарь цен, прямые рейсы, список авиакомпаний и аэропортов`
		}}
		siteGlobals={data.siteGlobals}
		locale={data.userPrefs?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(countrySchema ? [{ schema: countrySchema }] : [])
		]}
	/>
{/if}

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<!-- Группа навигации по странице -->
		<Section.Root className="grid grid-cols-1">
			<Section.NavGroup menuItems={anchorsButtons.countries} />
		</Section.Root>
		<!-- Календарь цен -->
		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={data.userGeo?.iataCode}
			destination={capitalCity?.iataCode}
			currency={data.userPrefs?.currency}
			locale={data.userPrefs?.locale as 'ru' | 'en'}
			flightsData={pageData.calendar}
			title={capitalCity
				? `Цены на авиабилеты в ${capitalCity.name} (${country?.name})`
				: `Цены на авиабилеты в ${country?.name || ''}`}
		/>

		<!-- Рейсы в страну (персонализированные из гео пользователя) -->
		{#if data.userGeo?.iataCode}
			<Sections.FlightsTickets
				sectionId="flight-tickets"
				title={capitalCity
					? `Билеты на самолет в ${capitalCity.name} (${country?.name})`
					: `Билеты на самолет в ${country?.name || ''}`}
				city={capitalCity}
				userPrefs={data.userPrefs}
				filters={{ mode: currentMode }}
				filterButtons={[
					{ label: 'Ближайшие даты', value: 'upcoming' },
					{ label: 'Самые дешевые', value: 'cheapest' },
					{ label: 'Прямые рейсы', value: 'direct' }
				]}
				flightsData={flights}
			/>
		{:else}
			<Section.Root>
				<p class="text-center text-gray-500">
					{'Не удалось определить ваше местоположение для показа рейсов'}
				</p>
			</Section.Root>
		{/if}

		<!-- Рейсы с группировкой по дням недели -->
		<!-- TODO: Implement client-side aggregation via $derived -->
		<!-- Backend no longer returns aggregatedFlightsByDayOfWeek -->
		{#if false}
			<Sections.FlightsSchedule
				flights={[]}
				sectionId="flight-schedule"
				title={`Расписание самолётов в ${capitalCity?.name || country?.name || ''} на сегодня и завтра`}
				subtitle={`Здесь представлено актуальное расписание рейсов в ${capitalCity?.name || country?.name || ''}. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${capitalCity?.name || country?.name || ''} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
			/>
		{/if}

		<CondensedSectionGrid>
			<!-- Факты о стране -->
			<Sections.Facts
				sectionId="facts"
				title={`Дешевые авиабилеты в ${country?.name || ''}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${facts?.directFlightsCount || 0}`,
						subtitle: `Кол-во прямых рейсов в ${country?.name || ''}`
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${facts?.airlinesCount || 0}`,
						subtitle: `Кол-во авиакомпаний летающих в ${country?.name || ''}`
					},
					{
						Icon: Icons.IconClocks45,
						title: `${facts?.airportsCount || 0}`,
						subtitle: `Количество аэропортов ${country?.name || ''}`
					}
				]}
			/>

			<!-- Список прямых рейсов в страну (из разных стран) -->
			{#if adaptedDirectRoutes.length > 0}
				<Sections.CitiesList
					title={`Прямые рейсы в ${country?.name || ''} летают из ${adaptedDirectRoutes.length} городов.`}
					subtitle="Направления с прямыми рейсами"
					cities={adaptedDirectRoutes}
				/>
			{/if}

			<!-- Список авиакомпаний летающих в страну -->
			<Sections.AirlinesList
				sectionId="airlines"
				title={`Авиакомпании летающие в ${country?.name || ''}`}
				airlines={pageData.airlines}
			/>

			<!-- Список аэропортов страны с ценами -->
			<Sections.AirportsList
				sectionId="airports"
				title={`Аэропорты ${country?.name || ''}`}
				airports={adaptedAirports}
			/>
		</CondensedSectionGrid>

		<!-- SEO блок для страны -->
		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={pageData?.country?.about?.title || ''}
				content={pageData?.countryDescriptionHtml || ''}
				imgUrl={'https://www.sourcesplash.com/i/random?q=country'}
				imgAlt={`Авиабилеты в ${country?.name || ''}`}
			></PictureSeoBlock>
		</Section.Root>

		<!-- Блок навигации популярных направлений -->
		<Section.Root>
			<FlightsNavigationBlock navigationData={page?.data?.flightNavigation} />
		</Section.Root>
		
		<!-- Хлебные крошки -->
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
