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
	import {
		adaptFlightsToDirections,
		adaptDirectFlightsToTickets,
		adaptAirportsWithPrices
	} from '$lib/adapters/country-page-adapters';

	const { data }: PageProps = $props();

	// Защита от null и type assertion для новых полей
	const pageData = data as any;
	const slug = $derived(pageData.slug);
	const country = $derived(pageData.country);
	const facts = $derived(pageData.facts);
	const _refs = $derived(pageData._refs || { countries: {}, airports: {}, airlines: {} });

	// Адаптированные данные для компонентов
	const adaptedFlights = $derived(
		pageData.flights && pageData._refs
			? adaptFlightsToDirections(pageData.flights, pageData._refs)
			: []
	);

	const adaptedDirectFlights = $derived(
		pageData.directFlightsToCountry && pageData._refs
			? adaptDirectFlightsToTickets(
					pageData.directFlightsToCountry,
					pageData._refs,
					pageData.meta?.currency || 'RUB'
				)
			: []
	);

	const adaptedAirports = $derived(
		pageData.airports && pageData._refs
			? adaptAirportsWithPrices(pageData.airports, pageData._refs)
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
			{#if country}
				<Section.TitleGroup title={`Цены на авиабилеты в ${country.name}`} />
			{/if}
		</Section.Root>
		<!-- Календарь цен -->
		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={data.userGeo?.iataCode}
			destination={capitalCity?.iataCode}
			currency={data.userPrefs?.currency}
			locale={data.userPrefs?.locale as 'ru' | 'en'}
			calendarPrices={pageData.calendar}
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
				userGeo={data.userGeo}
				userPrefs={data.userPrefs}
				filters={{ mode: currentMode }}
				flightsData={{ success: true, data: adaptedFlights }}
			/>
		{:else}
			<Section.Root>
				<p class="text-center text-gray-500">{'Не удалось определить ваше местоположение для показа рейсов'}</p>
			</Section.Root>
		{/if}
		
		<!-- Рейсы с группировкой по дням недели -->
		<Sections.FlightsSchedule
			sectionId="flight-schedule"
			title={`Расписание самолётов в ${capitalCity?.name || country?.name || ''} на сегодня и завтра`}
			subtitle={`Здесь представлено актуальное расписание рейсов в ${capitalCity?.name || country?.name || ''}. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${capitalCity?.name || country?.name || ''} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
		/>
		
		<CondensedSectionGrid>
			<!-- Факты о стране -->
			{#if facts}
				<Sections.Facts
					sectionId="facts"
					title={`Дешевые авиабилеты в ${country?.name || ''}`}
					items={[
						{
							Icon: Icons.IconAirplane45,
							title: `${facts.directFlightsCount || 0}`,
							subtitle: `Кол-во прямых рейсов в ${country?.name || ''}`
						},
						{
							Icon: Icons.IconRouteAndPoints,
							title: `${facts.airlinesCount || 0}`,
							subtitle: `Кол-во авиакомпаний летающих в ${country?.name || ''}`
						},
						{
							Icon: Icons.IconClocks45,
							title: `${facts.airportsCount || 0}`,
							subtitle: `Количество аэропортов ${country?.name || ''}`
						}
					]}
				/>
			{/if}

			<!-- Список прямых рейсов в страну (из разных стран) -->
			{#if adaptedDirectFlights.length > 0}
				<Sections.DirectFlights
					sectionId="direct-flights"
					title={`Прямые рейсы в ${country?.name || ''}`}
					subtitle="Направления с прямыми рейсами"
					tickets={adaptedDirectFlights}
				/>
			{/if}

			<!-- Список авиакомпаний летающих в страну -->
			{#if pageData.airlines && pageData.airlines.length > 0}
				<Sections.AirlinesList
					sectionId="airlines"
					title={`Авиакомпании летающие в ${country?.name || ''}`}
					airlines={pageData.airlines}
				/>
			{/if}

			<!-- Список аэропортов страны с ценами -->
			{#if adaptedAirports.length > 0}
				<Sections.AirportsList
					sectionId="airports"
					title={`Аэропорты ${country?.name || ''}`}
					airports={adaptedAirports}
				/>
			{/if}
		</CondensedSectionGrid>

		<!-- SEO блок для страны -->
		{#if pageData.country?.about}
			<Section.Root>
				<PictureSeoBlock
					layout="image-top"
					title={pageData.country.about?.title || ''}
					content={pageData.countryDescriptionHtml || ''}
					imgUrl={'https://www.sourcesplash.com/i/random?q=country'}
					imgAlt={`Авиабилеты в ${country?.name || ''}`}
				></PictureSeoBlock>
			</Section.Root>
		{/if}

		<Section.Root>
			<FlightsNavigationBlock navigationData={page.data.flightNavigation} />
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
