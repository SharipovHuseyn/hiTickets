<script lang="ts">
	import { page } from '$app/state';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import * as Icons from '$lib/components/icons';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import { anchorsButtons, seoDataAirportSherem } from '$lib/placeholder.data';
	import type { NormalizedDirection } from '$lib/server/cms/flights-types';
	import { cn } from '$lib/utils';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import { buildAirportSchema, buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import type { PageProps } from './$types';

	const { data }: PageProps = $props();

	let visibleCount = $state<number>(15);

	// Защита от null
	const airport = $derived(data.airport);

	// Текущий режим фильтрации (только UI-переключатель, без API вызовов)
	let currentMode = $state<'nearestDates' | 'cheapest' | 'direct'>('nearestDates');

	// Текущие рейсы для отображения (из предзагруженных данных)
	const flights = $derived<NormalizedDirection[]>(
		airport && data.flights ? data.flights[currentMode] : []
	);

	// Синхронизация visibleCount с данными при навигации между аэропортами
	$effect(() => {
		if (airport?.iataCode) {
			// Сбрасываем состояние при навигации
			visibleCount = 15;
			currentMode = 'nearestDates';
		}
	});

	// SEO schemas
	const breadcrumbSchema = $derived(
		airport
			? buildBreadcrumbSchema(
					[
						{ name: 'Главная', path: '/' },
						{ name: 'Авиабилеты', path: '/flights' },
						{ name: 'Аэропорты', path: '/airports' },
						{ name: airport.name }
					],
					page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const airportSchema = $derived(
		airport ? buildAirportSchema(airport, data.userPrefs?.locale || 'ru') : null
	);

	// Функция для переключения режимов (только UI, без API вызовов)
	// function setMode(mode: 'nearestDates' | 'cheapest' | 'direct') {
	// 	if (mode !== currentMode) {
	// 		currentMode = mode;
	// 		visibleCount = 15; // Сброс пагинации при переключении режима
	// 	}
	// }
</script>

{#if airport}
	<SeoHead
		meta={{
			title: `Аэропорт ${airport.name} (${airport.iataCode || ''})`,
			description: `Онлайн табло аэропорта ${airport.name}. Авиабилеты из аэропорта по лучшим ценам. Прямые рейсы и список авиакомпаний`
		}}
		siteGlobals={data.siteGlobals}
		locale={data.userPrefs?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(airportSchema ? [{ schema: airportSchema }] : [])
		]}
	/>
{/if}

<svelte:boundary onerror={(error) => console.error(error)}>
	<MainRoot>
		<Section.Root className="grid grid-cols-1" id="online-board">
			<Section.NavGroup menuItems={anchorsButtons.airports} />
			{#if airport}
				<Section.TitleGroup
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
			<Section.Root id="flight-tickets">
				<h3 class="mb-5 text-center text-22 tablet:text-23 desktop:text-29">
					Авиабилеты
					{#if data.userGeo?.success && 'city' in data.userGeo && data.userGeo.city}
						из {data.userGeo.city}
					{:else}
						из вашего города
					{/if}
					в аэропорт {airport.name} ({airport.iataCode})
				</h3>
				{#if !data.userGeo?.success}
					<!-- Заглушка при отсутствии геолокации -->
					<div
						class="mb-5 flex flex-col items-center gap-4 rounded-default border border-gray-200 bg-gray-50 px-6 py-8"
					>
						<div class="text-center">
							<p class="text-18 mb-2 font-medium">
								{data.userGeo?.message || 'Мы не смогли определить ваш город отправления'}
							</p>
							<p class="text-gray-600">
								Пожалуйста, используйте форму поиска выше для выбора маршрута.
							</p>
						</div>
					</div>
				{:else}
					<div
						class="mb-7.5 grid w-full place-items-start overflow-x-auto tablet:place-items-center"
					>
						<ul class="flex justify-center gap-2.5">
							<li>
								<button
									type="button"
									onclick={() => setMode('nearestDates')}
									class={cn(
										'transition-default h-10 rounded-default border px-4.5 whitespace-nowrap',
										'hover:border-blue-stroke hover:bg-selected-blue hover:text-accent-blue',
										currentMode === 'nearestDates'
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
										'transition-default h-10 rounded-default border px-4.5 whitespace-nowrap',
										'hover:border-blue-stroke hover:bg-selected-blue hover:text-accent-blue',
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
										'transition-default h-10 rounded-default border px-4.5 whitespace-nowrap',
										'hover:border-blue-stroke hover:bg-selected-blue hover:text-accent-blue',
										currentMode === 'direct'
											? 'border-blue-stroke bg-selected-blue text-accent-blue'
											: 'border-white bg-white'
									)}>Прямые рейсы</button
								>
							</li>
						</ul>
					</div>
					{#if flights.length === 0}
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
										imgUrl={flight.airline ? getAirlineLogoUrl(flight.airline.iataCode) : ''}
										airlineName={flight.airline?.name || 'Неизвестная авиакомпания'}
										iataCode={flight.airline?.iataCode || '-'}
										start={{
											city: flight.origin.name || flight.origin.iataCode,
											airport: flight.origin.iataCode,
											time: startTime,
											date: flight.departDate
										}}
										end={{
											city: flight.destination.name || flight.destination.iataCode,
											airport: flight.destination.iataCode,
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
								onclick={() => (visibleCount += 15)}
								class={cn(
									'inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-default',
									'transition-default border border-gray-200 bg-white font-medium',
									'hover:bg-selected-blue hover:text-accent-blue'
								)}
							>
								<span>Показать ещё</span><IconChevronDown />
							</button>
						{/if}
					{/if}
				{/if}
			</Section.Root>
		{/if}
		{#if airport}
			<CondensedSectionGrid>
				<!-- Факты -->
				<Sections.Facts
					title={`Интересные факты об аэропорте ${airport.name}`}
					items={[
						{
							Icon: Icons.IconAirplane45,
							title: `${typeof airport?.country === 'object' ? airport?.country?.name : '-'}`,
							subtitle: 'Страна аэропорта'
						},
						{
							Icon: Icons.IconRouteAndPoints,
							title: `${typeof airport?.city === 'object' ? airport?.city?.name : '-'}`,
							subtitle: 'Город аэропорта'
						},
						{
							Icon: Icons.IconClocks45,
							title: `${airport?.iataCode?.toUpperCase() ?? '-'}`,
							subtitle: 'IATA'
						},
						{
							Icon: Icons.IconAirplateWithClock,
							title: `${data.facts?.directionsFromAirport ?? '-'}`,
							subtitle: `направлений из ${airport?.iataCode ?? '-'}`
						},
						{
							Icon: Icons.IconArrowDownWithPercent,
							title: `${data.facts?.airlinesToAirport ?? '-'}`,
							subtitle: `Авиакомпаний летящих в ${airport?.iataCode ?? '-'}`
						},
						{
							Icon: Icons.IconCurrencySymbolCircle,
							title: `${data.facts?.directFlightsFromAirport ?? '-'}`,
							subtitle: `Прямые рейсы из ${airport?.name ?? '-'}`
						},
						{
							Icon: Icons.IconSunFilled45,
							title: `${data.facts?.directFlightsToAirport ?? '-'}`,
							subtitle: `Прямые рейсы в ${airport?.name ?? '-'}`
						},
						{
							Icon: Icons.IconMoonFilled45,
							title: `${data.facts?.citiesToAirport ?? '-'}`,
							subtitle: `городов летают в ${airport?.iataCode ?? '-'}`
						}
					]}
				/>
				<!-- Авиакомпании летающие в аэропорт -->
				<Sections.AirlinesList
					title={`Авиакомпании, летающие в аэропорт ${airport.name} (${airport.iataCode})`}
					subtitle={`Долететь до ${airport.name} можно на рейсах ${data.airlines?.length || ''} авиакомпаний.`}
					airlines={data.airlines ?? []}
				/>
				<!-- Прямые рейсы ИЗ аэропорта -->
				<Sections.DirectFlights
					title={`Прямые рейсы из ${airport.name} (${data.directFlightsFromAirport?.length || 0} рейсов)`}
					subtitle={`Просмотрите список прямых рейсов, вылетающих из аэропорта ${airport.name}. Здесь вы найдете актуальную информацию о направлениях, авиакомпаниях и расписании, что поможет вам спланировать ваше путешествие без пересадок.`}
					tickets={data.directFlightsFromAirport ?? []}
				/>
				<!-- Прямые рейсы В аэропорт -->
				<Sections.DirectFlights
					title={`Прямые рейсы в ${airport.name} (${data.directFlightsToAirport?.length || 0} рейсов)`}
					subtitle={`Просмотрите список прямых рейсов, прилетающих в аэропорт ${airport.name}. Здесь вы найдете актуальную информацию о направлениях, авиакомпаниях и расписании, что поможет вам спланировать ваше путешествие без пересадок.`}
					tickets={data.directFlightsToAirport ?? []}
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
		<Sections.FlightsNavigationMenu navigationData={data.flightNavigation} />
		<Sections.Breadcrumbs
			items={[
				{ label: 'Главная', href: '/flights', current: false },
				{ label: 'Аэропорты', href: '/', current: true }
			]}
		/>
	</MainRoot>
</svelte:boundary>
