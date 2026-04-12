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
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { anchorsButtons } from '$lib/placeholder.data';
	import type { CmsLocale } from '$lib/server/cms/locale-types';
	import { mediaUrlBuilder } from '$lib/utils';
	import { buildBreadcrumbSchema, buildPlaceSchema } from '$lib/utils/schema-builders';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	// Защита от null и type assertion для новых полей
	const pageData = $derived(data as any);
	const slug = $derived(pageData.slug);
	const country = $derived(pageData.pageData);
	const facts = $derived(country?.statistics || {});
	const countryDescriptionHtml = $derived((data.pageData?.about as any)?.descriptionHtml || '');

	const flights = $derived(pageData.flights || []);

	const adaptedAirports = $derived(
		pageData.airports
			? pageData.airports.map((item: any) => ({
					iataCode: item.iataCode,
					name: item.name || item.iataCode,
					slug: item.slug || (item.iataCode || '').toLowerCase(),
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
		siteGlobals={page.data.siteGlobals || data.pageGlobalData}
		locale={data.userPrefs?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(countrySchema ? [{ schema: countrySchema }] : [])
		]}
	/>
{/if}

<MainRoot>
	<svelte:boundary onerror={(error) => console.error(error)}>
		<!-- Группа навигации по странице -->
		<Section.Root className="grid grid-cols-1">
			<Section.NavGroup menuItems={anchorsButtons.countries} />
		</Section.Root>
		<!-- Календарь цен -->
		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={data.userGeo?.iataCode}
			destination={data.pageData.isoCode || ''}
			currency={data.userPrefs?.currency}
			locale={data.userPrefs?.locale as CmsLocale | undefined}
			flightsData={pageData.calendar}
			title={`Цены на авиабилеты в ${country?.name}`}
		/>

		<!-- Рейсы в страну (персонализированные из гео пользователя) -->
		{#if data.userGeo?.iataCode}
			<Sections.FlightsTickets
				sectionId="flight-tickets"
				title={`Билеты на самолет в ${country?.name}`}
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
		<Sections.FlightsSchedule
			flights={data.aggregatedFlightsByDayOfWeek}
			sectionId="flight-schedule"
			title={`Расписание самолётов в ${country?.name || ''}`}
			subtitle={`Здесь представлено актуальное расписание рейсов в ${country?.name || ''}. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${country?.name || ''} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
		/>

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
			<Sections.CitiesList
				title={`Прямые рейсы в ${country?.name || ''} летают из ${data.directFlightsToCountry.length} городов.`}
				subtitle="Направления с прямыми рейсами"
				cities={data.directFlightsToCountry}
			/>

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
				title={country?.about?.title || ''}
				content={countryDescriptionHtml}
				imgUrl={typeof data.pageData.about?.image === 'object' &&
				data.pageData.about?.image !== null &&
				'prefix' in data.pageData.about.image &&
				'filename' in data.pageData.about.image &&
				typeof data.pageData.about.image.prefix === 'string' &&
				typeof data.pageData.about.image.filename === 'string'
					? mediaUrlBuilder(data.pageData.about.image.prefix, data.pageData.about.image.filename)
					: `https://www.sourcesplash.com/i/random?q=${country?.name || 'country'}`}
				imgAlt={`Авиабилеты в ${country?.name || ''}`}
			></PictureSeoBlock>
		</Section.Root>

		<!-- Блок навигации популярных направлений -->
		<Section.Root>
			<FlightsNavigationBlock navigationData={page.data.flightNavigation} />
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
	</svelte:boundary>
</MainRoot>
