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
	import type { PageProps } from './$types';
	import type { NormalizedDirection } from '$lib/api/flights';

	const { data }: PageProps = $props();
	let visibleCount = $state<number>(10);
	const flightNavItems = [countries, cities, airlines, airports, routes];

	// Защита от null
	const airport = $derived(data.airport);

	// Реактивные данные рейсов
	let flights = $derived<NormalizedDirection[]>(
		data.flights?.success && data.flights.data ? data.flights.data : []
	);

	// Найти минимальную цену для определения самого дешевого билета
	const minPrice = $derived(
		flights.length > 0 ? Math.min(...flights.map((f) => f.price)) : Infinity
	);

	// Функция для переключения фильтров
	function applyFilter(filter: 'date' | 'price' | 'direct') {
		const url = new URL(window.location.href);
		if (filter === 'direct') {
			const currentDirect = url.searchParams.get('direct') === 'true';
			if (currentDirect) {
				url.searchParams.delete('direct');
			} else {
				url.searchParams.set('direct', 'true');
			}
		} else if (filter === 'price') {
			url.searchParams.set('sorting', 'price');
		} else if (filter === 'date') {
			url.searchParams.set('sorting', 'route');
		}
		window.location.href = url.toString();
	}

	// Проверка активности фильтра
	let isDirectActive = $derived(data.filters?.direct === true);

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
			</h3>
			<ul class="mb-7.5 flex max-w-full justify-center gap-2.5 overflow-x-auto">
				<li>
					<button
						type="button"
						onclick={() => applyFilter('date')}
						class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
						>На ближайшие даты</button
					>
				</li>
				<li>
					<button
						type="button"
						onclick={() => applyFilter('price')}
						class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
						>Самые дешевые</button
					>
				</li>
				<li>
					<button
						type="button"
						onclick={() => applyFilter('direct')}
						class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border {isDirectActive
							? 'border-blue-stroke bg-selected-blue text-accent-blue'
							: 'border-white bg-white'}"
						>Прямые рейсы</button
					>
				</li>
			</ul>
			{#if flights.length === 0}
				<p class="mb-3 text-center text-gray-500">
					{#if data.flights?.error}
						Ошибка загрузки данных: {data.flights.error.message}
					{:else}
						Нет доступных рейсов
					{/if}
				</p>
			{:else}
				<ul class="mb-3 flex flex-col gap-3">
					{#each flights.slice(0, visibleCount) as flight (flight.id)}
						<li>
							<TicketPreviewItem
								imgUrl={flight.airline
									? `https://pics.avs.io/200/200/${flight.airline}.png`
									: ''}
								airline={flight.airline || 'Неизвестная авиакомпания'}
								iataCode={flight.airline || '-'}
								start={{
									city: flight.origin,
									airport: flight.origin,
									time: new Date(flight.departDate).toLocaleTimeString('ru-RU', {
										hour: '2-digit',
										minute: '2-digit'
									}),
									date: flight.departDate
								}}
								end={{
									city: flight.destination,
									airport: flight.destination,
									time: flight.returnDate
										? new Date(flight.returnDate).toLocaleTimeString('ru-RU', {
												hour: '2-digit',
												minute: '2-digit'
								end={{
									city: flight.destination,
									airport: flight.destination,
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
								isCheapest={flight.price === minPrice}
							/>
						</li>
					{/each}
				</ul>
				{#if flights.length > visibleCount}
					<button
						onclick={() => (visibleCount += 10)}
						class="rounded-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-white font-medium hover:bg-selected-blue hover:text-accent-blue transition-default"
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
					title={`Прямые рейсы из ${airport.name} (230 рейсов) `}
					classContainer="mb-7.5"
				/>
				<div class="mb-7.5 grid w-full grid-cols-1 gap-4">
					<TicketPreviewItem
						variant="bordered"
						imgUrl="https://pics.avs.io/200/200/U2.png"
						airline="EasyJet"
						iataCode="U2"
						start={{ city: 'Москва', airport: 'Шереметьево', time: '19:15', date: '2024-06-19' }}
						end={{ city: 'Дубай', airport: 'Дубай', time: '8:30', date: '2024-06-20' }}
						price={21135}
					/>
					<TicketPreviewItem
						variant="bordered"
						imgUrl="https://pics.avs.io/200/200/U2.png"
						airline="EasyJet"
						iataCode="U2"
						start={{ city: 'Москва', airport: 'Шереметьево', time: '19:15', date: '2024-06-19' }}
						end={{ city: 'Дубай', airport: 'Дубай', time: '8:30', date: '2024-06-20' }}
						price={21135}
					/>
					<TicketPreviewItem
						variant="bordered"
						imgUrl="https://pics.avs.io/200/200/U2.png"
						airline="EasyJet"
						iataCode="U2"
						start={{ city: 'Москва', airport: 'Шереметьево', time: '19:15', date: '2024-06-19' }}
						end={{ city: 'Дубай', airport: 'Дубай', time: '8:30', date: '2024-06-20' }}
						price={21135}
					/>
				</div>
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
