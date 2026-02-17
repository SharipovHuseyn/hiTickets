<script lang="ts">
	import { page } from '$app/state';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import * as Icons from '$lib/components/icons';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { anchorsButtons } from '$lib/placeholder.data';
	import { buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import type { PageProps } from './$types';
	import type { EnrichedEntity, EnrichedFlightTicket } from '$lib/server/cms/flights-types';
	import type { CmsLocale } from '$lib/server/cms/locale-types';
	import type { RouteFacts, RouteAirport, RoutePageMeta } from '$lib/server/cms/route-page-types';
	import type { CalendarPrices } from '$lib/types/tickets-calendar';
	import type { SiteGlobal } from '$lib/server/cms/payload-types';

	type RoutePageViewData = PageProps['data'] & {
		meta: RoutePageMeta;
		calendar: CalendarPrices;
		flights: EnrichedFlightTicket[];
		facts: RouteFacts;
		airlines: EnrichedEntity[];
		airports: RouteAirport[];
		popularRoutes: EnrichedEntity[];
		pageGlobalData: Record<string, unknown> | null;
		siteGlobals: SiteGlobal | null;
	};

	const { data }: { data: RoutePageViewData } = $props();

	const routeMeta = $derived(data.meta);
	const origin = $derived(routeMeta?.origin || { iataCode: '', name: '' });
	const destination = $derived(routeMeta?.destination || { iataCode: '', name: '' });
	const routeTitle = $derived(
		`${origin.name || origin.iataCode} — ${destination.name || destination.iataCode}`
	);

	const flights = $derived(data.flights || []);
	const facts = $derived(data.facts || {});
	const airlines = $derived(data.airlines || []);
	const airports = $derived(data.airports || []);
	const popularRoutes = $derived(data.popularRoutes || []);
	const calendarData = $derived(
		data.calendar || {
			data: [],
			meta: {},
			stats: { minPrice: 0, maxPrice: 0, avgPrice: 0, daysWithPrices: 0 }
		}
	);

	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты', path: '/flights' },
				{ name: 'Маршруты', path: '/flights/routes' },
				{ name: routeTitle }
			],
			page.url.origin,
			data.meta?.locale || 'ru'
		)
	);

	const cityLikeTarget = $derived({
		iataCode: destination.iataCode,
		name: destination.name,
		slug: destination.slug || destination.iataCode?.toLowerCase()
	});

	const factsItems = $derived([
		{
			Icon: Icons.IconClocks45,
			title: `${facts.avgFlightTime ?? '-'}`,
			subtitle: 'Среднее время перелёта, мин'
		},
		{
			Icon: Icons.IconCurrencySymbolCircle,
			title: `${facts.minPrice ?? '-'}`,
			subtitle: 'Самая низкая цена'
		},
		{
			Icon: Icons.IconArrowDownWithPercent,
			title: `${facts.avgPrice ?? '-'}`,
			subtitle: 'Средняя цена авиабилета'
		},
		{
			Icon: Icons.IconAirplane45,
			title: `${facts.flightsPerWeek ?? 0}`,
			subtitle: 'Рейсов в неделю'
		},
		{
			Icon: Icons.IconSunFilled45,
			title: `${facts.earliestDeparture ? new Date(facts.earliestDeparture).toLocaleDateString('ru-RU') : '-'}`,
			subtitle: 'Самый ранний вылет'
		},
		{
			Icon: Icons.IconMoonFilled45,
			title: `${facts.latestDeparture ? new Date(facts.latestDeparture).toLocaleDateString('ru-RU') : '-'}`,
			subtitle: 'Самый поздний вылет'
		}
	]);
</script>

<SeoHead
	meta={{
		title: `Авиабилеты ${routeTitle}`,
		description: `Цены на авиабилеты по маршруту ${routeTitle}. Календарь цен, рейсы, авиакомпании и аэропорты.`
	}}
	siteGlobals={data.siteGlobals}
	locale={data.meta?.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }]}
/>

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1 mb-0">
			<Section.NavGroup menuItems={anchorsButtons.routes} />
		</Section.Root>

		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={origin.iataCode}
			destination={destination.iataCode}
			currency={data.meta?.currency}
			locale={data.meta?.locale as CmsLocale | undefined}
			title={`Цены на авиабилеты ${routeTitle}`}
			flightsData={calendarData}
		/>

		<Sections.FlightsTickets
			sectionId="flight-tickets"
			title={`Билеты на самолет <span class="text-accent-blue">${routeTitle}</span>`}
			city={cityLikeTarget}
			userPrefs={{ currency: data.meta?.currency || 'RUB', locale: data.meta?.locale || 'ru' }}
			filters={{ mode: 'upcoming' }}
			filterButtons={[
				{ label: 'Ближайшие даты', value: 'upcoming' },
				{ label: 'Самые дешевые', value: 'cheapest' },
				{ label: 'Прямые рейсы', value: 'direct' }
			]}
			flightsData={flights as any}
		/>

		<CondensedSectionGrid>
			<Sections.Facts
				sectionId="facts"
				title={`Факты о маршруте ${routeTitle}`}
				items={factsItems}
			/>

			<Sections.AirlinesList
				sectionId="airlines"
				title={`На маршруте <span class="text-accent-blue">${routeTitle}</span> летает ${airlines.length} авиакомпаний`}
				subtitle={airlines.length > 0
					? 'Список авиакомпаний, выполняющих рейсы по данному направлению.'
					: 'Данные об авиакомпаниях недоступны.'}
				{airlines}
			/>

			<Sections.AirportsList
				sectionId="airports"
				title={`Аэропорты маршрута ${routeTitle}`}
				airports={airports as any}
			/>

			<Sections.CitiesList
				title={`Популярные направления из ${origin.name || origin.iataCode}`}
				cities={popularRoutes}
			/>
		</CondensedSectionGrid>

		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={`Полезная информация о маршруте ${routeTitle}`}
				content={`Сравните цены и выберите оптимальный рейс по маршруту ${routeTitle}. Используйте календарь цен, чтобы найти самые выгодные даты перелёта.`}
				imgUrl={'https://www.sourcesplash.com/i/random?q=airline'}
				imgAlt={`Маршрут ${routeTitle}`}
			/>
		</Section.Root>

		<Sections.FlightsNavigationMenu
			navigationData={data.flightNavigation || page.data.flightNavigation}
		/>
		<Sections.Breadcrumbs
			items={[
				{ label: 'Главная', href: '/flights', current: false },
				{ label: 'Маршруты', href: '/flights/routes', current: false },
				{
					label: routeTitle,
					href: `/flights/routes/${origin.iataCode.toLowerCase()}/${destination.iataCode.toLowerCase()}`,
					current: true
				}
			]}
		/>
	</MainRoot>
</svelte:boundary>
