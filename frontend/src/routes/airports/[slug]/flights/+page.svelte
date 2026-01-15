<script lang="ts">
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import SectionTitle from '$lib/components/SectionTitle.svelte';
	import AirportStatsGrid from '$lib/components/StatsGrid/AirportStatsGrid.svelte';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import {
		airlines,
		airports,
		cities,
		countries,
		routes,
		seoDataAirportSherem
	} from '$lib/placeholder.data';
	import { cn } from '$lib/utils';
	import type { PageProps } from './$types';
	import type { NormalizedDirection } from '$lib/api/flights';
	import { fetchFlightDirections } from '$lib/api/flights-client';
	import { browser } from '$app/environment';
	import { setSearchFormContext, getUserGeoContext } from '$lib/contexts/search-form.svelte';

	const { data }: PageProps = $props();
	let visibleCount = $state<number>(10);
	let directFlightsVisibleCount = $state<number>(10);
	const flightNavItems = [countries, cities, airlines, airports, routes];

	// Защита от null
	const airport = $derived(data.airport);

	// Получаем геолокацию из root layout context
	const userGeo = getUserGeoContext();

	// Устанавливаем контекст для SearchForm
	// from: геолокация пользователя
	// to: аэропорт который открыл пользователь
	setSearchFormContext({
		from: userGeo ? { name: userGeo.city, iataCode: userGeo.iataCode } : null,
		to: airport ? { name: airport.name, iataCode: airport.iataCode } : null
	});

	// Защита от null
	const airport = $derived(data.airport);

	// Мутабельные данные рейсов (для client-side обновлений)
	let flights = $state<NormalizedDirection[]>(
		data.flights?.success && data.flights.data ? data.flights.data : []
	);

	// Реактивные данные прямых рейсов (не обновляются при переключении mode)
	const directFlights = $derived<NormalizedDirection[]>(
		data.directFlights?.success && data.directFlights.data ? data.directFlights.data : []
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

	// Fallback для no-JS: обычные ссылки
	function getFallbackHref(mode: 'upcoming' | 'cheapest' | 'direct'): string {
		const url = new URL(window.location.href);
		url.searchParams.set('mode', mode);
		return url.toString();
	}


</script>

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<SectionRoot className="grid grid-cols-1">
			{#if airport}
			<PageTitle
				classDiv="mb-10 mx-auto"
				title={`Онлайн табло аэропорта ${airport.name}: вылет и прилет`}
				subTitle={`Здесь вы можете просмотреть актуальное расписание рейсов в ${airport.name} и из него. Узнайте точное время вылета и прилёта, сравните предложения разных авиакомпаний и спланируйте поездку заранее. Все данные обновляются в реальном времени, а подробная информация о задержках и отменах рейсов доступна на официальном сайте аэропорта.`}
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
		</SectionRoot>
		{#if airport}
		<SectionRoot>
			<h3 class="text-22 tablet:text-23 desktop:text-29 mb-5 text-center">
				Авиабилеты из аэропорта {airport.name} ({airport.iataCode})
				{#if data.userGeo}
					в {data.userGeo}
				{/if}
			</h3>
			<ul class="mb-7.5 flex max-w-full justify-center gap-2.5 overflow-x-auto">
				<li>
					<button
						type="button"
						onclick={() => setMode('upcoming')}
						class={cn(
							'rounded-default transition-default px-4.5 h-10 border',
							'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
							currentMode === 'upcoming'
								? 'border-blue-stroke bg-selected-blue text-accent-blue'
								: 'border-white bg-white'
						)}
					>На ближайшие даты</button>
				</li>
				<li>
					<button
						type="button"
						onclick={() => setMode('cheapest')}
						class={cn(
							'rounded-default transition-default px-4.5 h-10 border',
							'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
							currentMode === 'cheapest'
								? 'border-blue-stroke bg-selected-blue text-accent-blue'
								: 'border-white bg-white'
						)}
					>Самые дешевые</button>
				</li>
				<li>
					<button
						type="button"
						onclick={() => setMode('direct')}
						class={cn(
							'rounded-default transition-default px-4.5 h-10 border',
							'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
							currentMode === 'direct'
								? 'border-blue-stroke bg-selected-blue text-accent-blue'
								: 'border-white bg-white'
						)}
					>Прямые рейсы</button>
				</li>
			</ul>
			
			{#if loading}
				<!-- Loading spinner -->
				<div class="flex justify-center items-center py-10">
					<div class="animate-spin rounded-full h-12 w-12 border-b-2 border-accent-blue"></div>
				</div>
			{:else if error}
				<!-- Inline error -->
				<div class="bg-red-50 border border-red-200 rounded-default px-6 py-4 mb-5">
					<p class="text-red-700 text-center">{error}</p>
					<button
						type="button"
						onclick={() => setMode(currentMode)}
						class="mt-3 mx-auto block text-accent-blue hover:underline"
					>
						Попробовать снова
					</button>
				</div>
			{:else if flights.length === 0}
				<p class="mb-3 text-center text-gray-500">Билеты не найдены</p>
			{:else}
				<ul class="mb-3 flex flex-col gap-3">
					{#each flights.slice(0, visibleCount) as flight (flight.id)}
						<li>
							<TicketPreviewItem
								imgUrl={flight.airline
									? `https://pics.avs.io/200/200/${flight.airline.code}.png`
									: ''}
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
						</li>
					{/each}
				</ul>
				{#if flights.length > visibleCount}
					<button
						onclick={() => (visibleCount += 10)}
						disabled={loading}
						class={cn(
							'rounded-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2',
							'font-medium transition-default border border-gray-200',
							'hover:bg-selected-blue hover:text-accent-blue',
							loading ? 'opacity-50 cursor-not-allowed bg-gray-100' : 'bg-white'
						)}
					>
						<span>Показать ещё</span><IconChevronDown />
					</button>
				{/if}
			{/if}
		</SectionRoot>
		{/if}
		{#if airport}
		<CondensedSectionGrid>
			<SectionRoot className="bg-white rounded-default px-11.25 py-10">
				<SectionTitle
					title={`Аэропорт ${airport.name} (${airport.iataCode})`}
					classTitle="mb-5"
				/>
				<AirportStatsGrid {airport} />
			</SectionRoot>
			<SectionRoot className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
				<SectionTitle
					title={`36 авиакомпаний, летающие в аэропорт ${airport.name} (${airport.iataCode})`}
					subTitle={`Долететь до ${airport.name} можно на рейсах более 36 авиакомпаний. Среди ведущих перевозчиков с прямым сообщением выделяются: Аэрофлот, Победа, Turkish Airlines и другие. Самый короткий перелёт по маршруту Череповец – Москва выполняет авиакомпания Аэрофлот, рейс D2 151. Самолёт Bombardier CRJ200 преодолевает расстояние между аэропортами примерно за 00:50 мин.`}
					classContainer="mb-7.5"
				/>
				<div class="mb-7.5 grid grid-cols-5 gap-4">
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
					<AirlineItem href="/airlines/SU" name="Аэрофлот" code="SU"></AirlineItem>
				</div>
				<GhostButton className="self-center" onClick={() => (visibleCount += 5)}>
					Все авиакомпании
				</GhostButton>
			</SectionRoot>
			<SectionRoot className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
				<SectionTitle
					title={`Прямые рейсы из ${airport.name} (${directFlights.length} рейсов)`}
					classContainer="mb-7.5"
				/>
				{#if directFlights.length === 0}
					<p class="mb-3 text-center text-gray-500">Прямые рейсы не найдены</p>
				{:else}
					<div class="mb-7.5 grid w-full grid-cols-1 gap-4">
						{#each directFlights.slice(0, directFlightsVisibleCount) as flight (flight.id)}
							<TicketPreviewItem
								variant="bordered"
								imgUrl={flight.airline
									? `https://pics.avs.io/200/200/${flight.airline.code}.png`
									: ''}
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
							class="rounded-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-white font-medium hover:bg-selected-blue hover:text-accent-blue transition-default border border-gray-200"
						>
							<span>Показать ещё</span><IconChevronDown />
						</button>
					{/if}
				{/if}
			</SectionRoot>
		</CondensedSectionGrid>
		<SectionRoot>
			<PictureSeoBlock
				title={seoDataAirportSherem.title({
					airport: airport.name || '',
					iataCode: airport.iataCode || '',
					country: (typeof airport.country === 'string' ? airport.country : airport.country?.name) || ''
				})}
				content={seoDataAirportSherem.content}
				imgUrl={seoDataAirportSherem.imgUrl}
				imgAlt={seoDataAirportSherem.imgAlt({ airport: airport.name || '' })}
			></PictureSeoBlock>
		</SectionRoot>
		{/if}
		<SectionRoot>
			<FlightsNavigationBlock menuData={flightNavItems} />
		</SectionRoot>
		<SectionRoot className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Аэропорты', href: '/', current: true }
				]}
			/>
		</SectionRoot>
	</MainRoot>
</svelte:boundary>
