<script lang="ts">
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import IconAirplane45 from '$lib/components/icons/IconAirplane45.svelte';
	import IconAirplateWithClock from '$lib/components/icons/IconAirplateWithClock.svelte';
	import IconArrowDownWithPercent from '$lib/components/icons/IconArrowDownWithPercent.svelte';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import IconClocks45 from '$lib/components/icons/IconClocks45.svelte';
	import IconCurrencySymbolCircle from '$lib/components/icons/IconCurrencySymbolCircle.svelte';
	import IconMoonFilled45 from '$lib/components/icons/IconMoonFilled45.svelte';
	import IconRouteAndPoints from '$lib/components/icons/IconRouteAndPoints.svelte';
	import IconSunFilled45 from '$lib/components/icons/IconSunFilled45.svelte';
	import InfoButton from '$lib/components/InfoButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchTicketsButton from '$lib/components/SearchTicketsButton.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import SectionTitle from '$lib/components/SectionTitle.svelte';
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

	const { data }: PageProps = $props();

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<MainRoot>
		<SectionRoot className="flex justify-center">
			<PageTitle
				title={`Онлайн табло аэропорта ${data.airport.name}: вылет и прилет`}
				subTitle={`Здесь вы можете просмотреть актуальное расписание рейсов в ${data.airport.name} и из него. Узнайте точное время вылета и прилёта, сравните предложения разных авиакомпаний и спланируйте поездку заранее. Все данные обновляются в реальном времени, а подробная информация о задержках и отменах рейсов доступна на официальном сайте аэропорта.`}
			/>
		</SectionRoot>
		<SectionRoot>
			{#if data.airport?.yandexCode}
				<iframe
					title="Онлайн табло аэропорта"
					frameborder="0"
					style="border-radius: 13px; overflow: hidden; border: 0; width: 100%; height: 302px;"
					src={`https://rasp.yandex.ru/informers/station/${data.airport?.yandexCode?.slice(1)}/?size=5&amp;color=1&amp;type=tablo`}
				></iframe>
			{:else}
				<p class="text-center">К сожалению, онлайн табло для этого аэропорта недоступно.</p>
			{/if}
		</SectionRoot>
		<SectionRoot>
			<h3 class="text-22 tablet:text-23 desktop:text-29 mb-5 text-center">
				Авиабилеты из аэропорта {data.airport.name} ({data.airport.iataCode})
			</h3>
			<ul class="mb-7.5 flex max-w-full justify-center gap-2.5 overflow-x-auto">
				<li>
					<button
						type="button"
						class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
						>На ближайшие даты</button
					>
				</li>
				<li>
					<button
						type="button"
						class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
						>Самые дешевые</button
					>
				</li>
				<li>
					<button
						type="button"
						class="rounded-default hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke transition-default px-4.5 h-10 border border-white bg-white"
						>Прямые рейсы</button
					>
				</li>
			</ul>

			<ul class="mb-3">
				<li>
					<TicketPreviewItem
						imgUrl="https://pics.avs.io/200/200/U2.png"
						airline="EasyJet"
						iataCode="U2"
						start={{ city: 'Москва', airport: 'Шереметьево', time: '19:15', date: '2024-06-19' }}
						end={{ city: 'Дубай', airport: 'Дубай', time: '8:30', date: '2024-06-20' }}
						price={21135}
					/>
				</li>
			</ul>
			<div
				class="rounded-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 bg-white font-medium"
			>
				<span>Показать ещё</span><IconChevronDown />
			</div>
		</SectionRoot>
		<SectionRoot className="bg-white rounded-default px-11.25 py-10">
			<SectionTitle
				title={`Аэропорт ${data.airport?.name ?? 'неизвестен'} (${data.airport?.iataCode ?? '-'})`}
				classTitle="mb-5"
			/>
			<div class="grid grid-cols-4 gap-8">
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconAirplane45 /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold"
						>{data.airport?.country?.name ?? '-'}</span
					>
					<span>Страна аэропорта</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconRouteAndPoints /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold"
						>{data.airport?.city?.name ?? '-'}</span
					>
					<span>Город аэропорта</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconClocks45 /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold"
						>{data.airport?.iataCode ?? '-'}</span
					>
					<span>IATA</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconAirplateWithClock /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{data.airport.statistics?.countriesCount ?? '-'}</span>
					<span>стран летают в {data.airport?.iataCode ?? '-'}</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconArrowDownWithPercent /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{data.airport.statistics?.airlinesCount ?? '-'}</span>
					<span>Авиакомпании летящие в {data.airport?.iataCode ?? '-'}</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconCurrencySymbolCircle /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{data.airport.statistics?.directFlightsFrom ?? '-'}</span>
					<span>Прямые рейсы из {data.airport?.name ?? '-'}</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconSunFilled45 /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{data.airport.statistics?.directFlightsTo ?? '-'}</span>
					<span>Прямые рейсы в {data.airport?.name ?? '-'}</span>
				</div>
				<div
					class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4"
				>
					<span class="mb-8"><IconMoonFilled45 /></span>
					<span class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{data.airport.statistics?.citiesCount ?? '-'}</span>
					<span>городов летают в {data.airport?.iataCode ?? '-'}</span>
				</div>
			</div>
		</SectionRoot>
		<SectionRoot>
			<PictureSeoBlock
				title={seoDataAirportSherem.title({
					airport: data.airport?.name,
					iataCode: data.airport?.iataCode,
					country: data.airport?.country?.name
				})}
				content={seoDataAirportSherem.content}
				imgUrl={seoDataAirportSherem.imgUrl}
				imgAlt={seoDataAirportSherem.imgAlt({ airport: data.airport.name })}
			></PictureSeoBlock>
		</SectionRoot>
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
