<script lang="ts">
	import { browser } from '$app/environment';
	import type { NormalizedDirection } from '$lib/api/flights';
	import { fetchFlightDirections } from '$lib/api/flights-client';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import * as Icons from '$lib/components/icons';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import {
		airlines,
		airports,
		anchorsButtons,
		cities,
		countries,
		routes,
		seoDataAirportSherem
	} from '$lib/placeholder.data';
	import { cn } from '$lib/utils';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	let visibleCount = $state<number>(10);
	let directFlightsVisibleCount = $state<number>(10);
	const flightNavItems = [countries, cities, airlines, airports, routes];

	// Защита от null
	const airport = $derived(data.airport);

	// Мутабельные данные рейсов (для client-side обновлений)
	let flights = $state<NormalizedDirection[]>(
		data.flights?.success && data.flights.data ? data.flights.data : []
	);

	// Прямые рейсы ИЗ аэропорта (не обновляются при переключении mode)
	const directFlightsFrom = $derived<NormalizedDirection[]>(
		data.directFlightsFrom?.success && data.directFlightsFrom.data ? data.directFlightsFrom.data : []
	);

	// Прямые рейсы В аэропорт
	const directFlightsTo = $derived<NormalizedDirection[]>(
		data.directFlightsTo?.success && data.directFlightsTo.data ? data.directFlightsTo.data : []
	);

	// Текущий режим фильтрации
	let currentMode = $state<'upcoming' | 'cheapest' | 'direct'>(data.filters?.mode || 'upcoming');

	// Loading и error состояния
	let loading = $state(false);
	let error = $state<string | null>(null);

	// Функция для переключения режимов (client-side)
	async function setMode(mode: 'upcoming' | 'cheapest' | 'direct') {
		if (!airport || !browser) return;

		// Если уже в этом режиме - ничего не делаем
		if (mode === currentMode) return;

		try {
			loading = true;
			error = null;

			// Загружаем данные с кешированием
			const result = await fetchFlightDirections({
				origin: airport.iataCode,
				mode,
				destination: data.userGeo || undefined,
				currency: data.userPrefs?.currency,
				locale: data.userPrefs?.locale,
				limit: 10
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

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1">
			<Section.NavGroup menuItems={anchorsButtons.airports} />
			{#if airport}
				<Section.TitleGroup
					classContainer="mb-10"
					title={`Онлайн табло аэропорта ${airport.name}: вылет и прилет`}
					subtitle={`Здесь вы можете просмотреть актуальное расписание рейсов в ${airport.name} и из него. Узнайте точное время вылета и прилёта, сравните предложения разных авиакомпаний и спланируйте поездку заранее. Все данные обновляются в реальном времени, а подробная информация о задержках и отменах рейсов доступна на официальном сайте аэропорта.`}
				/>
				{#if airport?.yandexCode}
					<iframe
						title={'Онлайн табло аэропорта ' + airport.name}
						sandbox="allow-scripts allow-same-origin"
						frameborder="0"
						style="border-radius: 13px; overflow: hidden; border: 0; width: 100%; height: 302px;"
						src={`https://rasp.yandex.ru/informers/station/${airport.yandexCode.slice(1)}/?size=5&amp;color=1&amp;type=tablo`}
					></iframe>
				{:else}
					<p class="text-center">К сожалению, онлайн табло для этого аэропорта недоступно.</p>
				{/if}
			{/if}
		</Section.Root>
		{#if airport}
			<Section.Root>
				<h3 class="text-22 tablet:text-23 desktop:text-29 mb-5 text-center">
					Авиабилеты из аэропорта {airport.name} ({airport.iataCode})
					{#if data.userGeo}
						в {data.userGeo}
					{/if}
				</h3>
				<div class="mb-7.5 grid place-items-start tablet:place-items-center w-full overflow-x-auto">
				<ul class="flex justify-center gap-2.5">
					<li>
						<button
							type="button"
							onclick={() => setMode('upcoming')}
							class={cn(
								'rounded-default transition-default px-4.5 h-10 border whitespace-nowrap',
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
								'rounded-default transition-default px-4.5 h-10 border whitespace-nowrap',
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
								'rounded-default transition-default px-4.5 h-10 border whitespace-nowrap',
								'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
								currentMode === 'direct'
									? 'border-blue-stroke bg-selected-blue text-accent-blue'
									: 'border-white bg-white'
							)}>Прямые рейсы</button
						>
					</li>
				</ul>
				</div>
				{#if loading}
					<!-- Loading spinner -->
					<div class="flex items-center justify-center py-10">
						<div class="border-accent-blue h-12 w-12 animate-spin rounded-full border-b-2"></div>
					</div>
				{:else if error}
					<!-- Inline error -->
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
							{@const startTime = new Date(flight.departDate).toLocaleTimeString('ru-RU', {
								hour: '2-digit',
								minute: '2-digit'
							})}
							{@const endTime = flight.arrivalDate
								? new Date(flight.arrivalDate).toLocaleTimeString('ru-RU', {
										hour: '2-digit',
										minute: '2-digit'
									})
								: '—'}
							<li>
								<TicketPreviewItem
									imgUrl={flight.airline ? getAirlineLogoUrl(flight.airline.code) : ''}
									airline={flight.airline?.name || 'Неизвестная авиакомпания'}
									iataCode={flight.airline?.code || '-'}
									start={{
										city: flight.origin.name || flight.origin.code,
										airport: flight.origin.code,
										time: startTime,
										date: flight.departDate
									}}
									end={{
										city: flight.destination.name || flight.destination.code,
										airport: flight.destination.code,
										time: endTime,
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
		{/if}
		{#if airport}
			<CondensedSectionGrid>
				<Sections.StatsGrid
					title={`Интересные факты об аэропорте ${airport.name}`}
					items={[
						{
							Icon: Icons.IconAirplane45,
							title: `${airport?.country?.name ?? '-'}`,
							subtitle: 'Страна аэропорта'
						},
						{
							Icon: Icons.IconRouteAndPoints,
							title: `${airport?.city?.name ?? '-'}`,
							subtitle: 'Город аэропорта'
						},
						{
							Icon: Icons.IconClocks45,
							title: `${airport?.iataCode?.toUpperCase() ?? '-'}`,
							subtitle: 'IATA'
						},
						{
							Icon: Icons.IconAirplateWithClock,
							title: `${airport.statistics?.countriesCount ?? '-'}`,
							subtitle: `стран летают в ${airport?.iataCode ?? '-'}`
						},
						{
							Icon: Icons.IconArrowDownWithPercent,
							title: `${airport.statistics?.airlinesCount ?? '-'}`,
							subtitle: `Авиакомпании летящие в ${airport?.iataCode ?? '-'}`
						},
						{
							Icon: Icons.IconCurrencySymbolCircle,
							title: `${airport.statistics?.directFlightsFrom ?? '-'}`,
							subtitle: `Прямые рейсы из ${airport?.name ?? '-'}`
						},
						{
							Icon: Icons.IconSunFilled45,
							title: `${airport.statistics?.directFlightsTo ?? '-'}`,
							subtitle: `Прямые рейсы в ${airport?.name ?? '-'}`
						},
						{
							Icon: Icons.IconMoonFilled45,
							title: `${airport.statistics?.citiesCount ?? '-'}`,
							subtitle: `городов летают в ${airport?.iataCode ?? '-'}`
						}
					]}
				/>
				<Sections.AirlinesFlyingTo
					title={`Авиакомпании, летающие в аэропорт ${airport.name} (${airport.iataCode})`}
					subtitle={`Долететь до ${airport.name} можно на рейсах более 36 авиакомпаний. Среди ведущих перевозчиков с прямым сообщением выделяются: Аэрофлот, Победа, Turkish Airlines и другие. Самый короткий перелёт по маршруту Череповец – Москва выполняет авиакомпания Аэрофлот, рейс D2 151. Самолёт Bombardier CRJ200 преодолевает расстояние между аэропортами примерно за 00:50 мин.`}
					airlines={airlines.items}
				/>
				<!-- Прямые рейсы ИЗ аэропорта -->
				<Sections.DirectFlights
					title={`Прямые рейсы из ${airport.name} (${directFlightsFrom.length} рейсов)`}
					subtitle={`Просмотрите список прямых рейсов, вылетающих из аэропорта ${airport.name}. Здесь вы найдете актуальную информацию о направлениях, авиакомпаниях и расписании, что поможет вам спланировать ваше путешествие без пересадок.`}
					tickets={directFlightsFrom}
				/>
				<!-- Прямые рейсы В аэропорт -->
				<Sections.DirectFlights
					title={`Прямые рейсы в ${airport.name} (${directFlightsTo.length} рейсов)`}
					subtitle={`Просмотрите список прямых рейсов, прилетающих в аэропорт ${airport.name}. Здесь вы найдете актуальную информацию о направлениях, авиакомпаниях и расписании, что поможет вам спланировать ваше путешествие без пересадок.`}
					tickets={directFlightsTo}
				/>
			</CondensedSectionGrid>
			<Section.Root>
				<PictureSeoBlock
					title={seoDataAirportSherem.title({
						airport: airport.name || '',
						iataCode: airport.iataCode || '',
						country:
							(typeof airport.country === 'string' ? airport.country : airport.country?.name) || ''
					})}
					content={seoDataAirportSherem.content}
					imgUrl={seoDataAirportSherem.imgUrl}
					imgAlt={seoDataAirportSherem.imgAlt({ airport: airport.name || '' })}
				></PictureSeoBlock>
			</Section.Root>
		{/if}
		<Sections.FlightsNavigationMenu menuData={flightNavItems} />
		<Sections.Breadcrumbs
			items={[
				{ label: 'Главная', href: '/flights', current: false },
				{ label: 'Аэропорты', href: '/', current: true }
			]}
		/>
	</MainRoot>
</svelte:boundary>
