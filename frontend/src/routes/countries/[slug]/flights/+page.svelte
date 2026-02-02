<script lang="ts">
	import * as Icons from '$lib/components/icons';
	import { browser } from '$app/environment';
	import type { NormalizedDirection } from '$lib/api/flights';
	import { fetchFlightDirections } from '$lib/api/flights-client';
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { SeoHead } from '$lib/components/seo';
	import { buildPlaceSchema, buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import { page } from '$app/stores';
	import { anchorsButtons } from '$lib/placeholder.data';
	import { cn } from '$lib/utils';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import type { PageProps } from './$types';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';

	const { data }: PageProps = $props();

	// Защита от null
	const slug = $derived(data.slug);
	const country = $derived(data.country);
	const countryCities = $derived(data.countryCities || []);
	const capitalCity = $derived(data.capitalCity);

	// Мутабельные данные рейсов (для client-side обновлений)
	let flights = $state<NormalizedDirection[]>(
		(data.directFlightsFrom as any)?.success && (data.directFlightsFrom as any).data
			? (data.directFlightsFrom as any).data
			: []
	);

	// Реактивные данные прямых рейсов (не обновляются при переключении mode)
	const directFlightsFrom = $derived<NormalizedDirection[]>(
		(data.directFlightsFrom as any)?.success && (data.directFlightsFrom as any).data
			? (data.directFlightsFrom as any).data
			: []
	);

	const directFlightsTo = $derived<NormalizedDirection[]>(
		(data.directFlightsTo as any)?.success && (data.directFlightsTo as any).data
			? (data.directFlightsTo as any).data
			: []
	);

	// Текущий режим фильтрации (удален в новой реализации)
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct'>('upcoming');

	// Pagination
	let visibleCount = $state<number>(10);
	let directFlightsVisibleCount = $state<number>(10);

	// Loading и error состояния
	let loading = $state(false);
	let error = $state<string | null>(null);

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
					$page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const countrySchema = $derived(
		country ? buildPlaceSchema(country, 'Country', data.userPrefs?.locale || 'ru') : null
	);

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
				destination: data.userGeo?.iataCode || undefined,
				limit: 10,
				currency: data.userPrefs?.currency,
				locale: data.userPrefs?.locale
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
</script>

{#if country}
	<SeoHead
		meta={{
			title: `Авиабилеты в ${country.name}`,
			description: `Авиабилеты в ${country.name}. Календарь цен, прямые рейсы, список авиакомпаний и аэропортов`
		}}
		pageGlobals={data.pageData || undefined}
		locale={data.userPrefs?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(countrySchema ? [{ schema: countrySchema }] : [])
		]}
	/>
{/if}

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1">
			<Section.NavGroup menuItems={anchorsButtons.countries} />
			{#if country}
				<Section.TitleGroup title={`Цены на авиабилеты в ${country.name}`} />
			{/if}
		</Section.Root>
		<Sections.TicketsCalendar
			sectionId="price-calendar"
			origin={data.userGeo?.iataCode}
			destination={capitalCity?.iataCode}
			currency={data.userPrefs?.currency}
			locale={data.userPrefs?.locale as 'ru' | 'en'}
			initialPrices={data.calendar || []}
			title={capitalCity
				? `Цены на авиабилеты в ${capitalCity.name} (${country?.name})`
				: `Цены на авиабилеты в ${country?.name || ''}`}
		/>

		<Sections.TicketsToDirection
			sectionId="flight-tickets"
			title={capitalCity
				? `Билеты на самолет в ${capitalCity.name} (${country?.name})`
				: `Билеты на самолет в ${country?.name || ''}`}
			city={capitalCity}
			userGeo={data.userGeo}
			userPrefs={data.userPrefs}
			filters={{ mode: currentMode }}
			flightsData={data.directFlightsFrom?.success
				? { success: true, data: data.directFlightsFrom.data || [] }
				: undefined}
		/>
		<Sections.FlightsSchedule
			sectionId="flight-schedule"
			title={`Расписание самолётов в ${capitalCity?.name || country?.name || ''} на сегодня и завтра`}
			subtitle={`Здесь представлено актуальное расписание рейсов в ${capitalCity?.name || country?.name || ''}. Вы также можете выбрать любую другую дату, чтобы заранее спланировать поездку. В расписании указано точное время вылета и прибытия, а также авиакомпании, выполняющие рейсы в ${capitalCity?.name || country?.name || ''} в ближайшие дни. Все данные обновляются автоматически и отражают текущее состояние рейсов, включая изменения, задержки и отмены.`}
		/>
		{#if country && countryCities.length > 0}
			<CondensedSectionGrid>
				<Sections.StatsGrid
					sectionId="facts"
					title={`Дешевые авиабилеты в ${country.name}`}
					items={[
						{
							Icon: Icons.IconAirplane45,
							title: `${data.countryFlightFacts?.directFlightsToCount || 0}`,
							subtitle: `Кол-во прямых рейсов в ${country.name}`
						},
						{
							Icon: Icons.IconRouteAndPoints,
							title: `${data.flightAnalysis?.airlines.length || 0}`,
							subtitle: `Кол-во авиакомпаний летающих в ${country.name}`
						},
						{
							Icon: Icons.IconClocks45,
							title: `${countryCities.length ?? '-'}`,
							subtitle: `Количество городов ${country.name}`
						}
					]}
				/>

				<!-- Список авиакомпаний -->
				<Sections.AirlinesList sectionId="airlines" title="" airlines={[]} />

				<!-- Список аэропортов страны -->
				<Sections.AirportsList
					sectionId="airports"
					title={`Аэропорты ${country.name}`}
					airports={data.countryAirports || []}
				/>

				<!-- Список прямых рейсов -->
				<Sections.DirectFlights tickets={[]} title={''} subtitle={''} />
			</CondensedSectionGrid>
		{/if}

		<!-- SEO блок для страны -->
		<Section.Root>
			<PictureSeoBlock
				layout="image-top"
				title={data.country.about?.title || ''}
				content={data.countryDescriptionHtml || ''}
				imgUrl={'https://www.sourcesplash.com/i/random?q=country'}
				imgAlt={`Авиабилеты в ${country?.name || ''}`}
			></PictureSeoBlock>
		</Section.Root>

		<Section.Root>
			<FlightsNavigationBlock navigationData={$page.data.flightNavigation} />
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
