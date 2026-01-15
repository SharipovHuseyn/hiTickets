<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainPageSeoBlock from '$lib/components/MainPageSeoBlock.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import AirlineCard from '$lib/components/MicroCards/AirlineCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PageTitle from '$lib/components/PageTitle.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import {
		airlines,
		airlinesData,
		airports,
		cities,
		countries,
		routes,
		seoDataFlights
	} from '$lib/placeholder.data';
	import type { PageData } from './$types';
	import { anchorsButtons } from '$lib/placeholder.data';
	import AnchorButton from '$lib/components/AnchorButton.svelte';
	import BaseButton from '$lib/components/BaseButton.svelte';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import InfoButton from '$lib/components/InfoButton.svelte';
	import SearchTicketsButton from '$lib/components/SearchTicketsButton.svelte';
	import { setSearchFormContext, getUserGeoContext } from '$lib/contexts/search-form.svelte';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	// Получаем геолокацию из root layout context
	const userGeo = getUserGeoContext();

	// Устанавливаем контекст для SearchForm
	// from: геолокация пользователя
	// to: пустое (страница авиакомпании - не знаем куда пользователь хочет лететь)
	setSearchFormContext({
		from: userGeo ? { name: userGeo.city, iataCode: userGeo.iataCode } : null,
		to: null
	});

	let selectedButtonState = $state<string>('direct-flight');

	const flightNavItems = [countries, cities, airlines, airports, routes];
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<MainRoot>
		<SectionRoot class="mb-7.5">
			<div class="gap-2.75 mb-10 flex justify-center">
				{#each anchorsButtons.airlines as anchor}
					<AnchorButton href={`#${anchor.anchor}`} ariaLabel={anchor.label}
						>{anchor.label}</AnchorButton
					>
				{/each}
			</div>
			<PageTitle title={`Билеты на самолеты ${data.airline.name}`} />
			<p class="p3 max-w-2/3 mt-5 mx-auto text-center">
				Выбирайте авиабилеты {data.airline.name} онлайн — прямые рейсы и маршруты с пересадками доступны
				ниже. Сравните цены, время в пути и выберите оптимальный вариант перелёта без комиссии. При необходимости
				вы можете оформить покупку билетов на официальном сайте {data.airline.name} на русском языке
				или связаться с поддержкой по контактам ниже.
			</p>
			<div class="flex justify-center gap-2.5 mt-5">
				{#each [{ label: 'Прямой рейс', id: 'direct-flight' }, { label: 'С пересадкой', id: 'with-stop' }] as item}
					<BaseButton
						type="button"
						className={selectedButtonState === item.id ? 'bg-selected-blue' : ''}
						onclick={() => (console.log(item.label), (selectedButtonState = item.id))}
						data-selected={item.id}>{item.label}</BaseButton
					>
				{/each}
			</div>
		</SectionRoot>
		<SectionRoot>
			<div>
				<ul class="mb-3">
				<li>
					<div class="p-7.5 rounded-default flex bg-white">
						<div class="w-1/7 flex flex-col">
							<span>ЛОГО</span>
							<div class="text-sm">
								<span class="font-medium">EasyJet</span>
								<span class="text-gray-500">U2</span>
							</div>
						</div>
						<div class="me-10 flex grow flex-col">
							<div class="text-29 border-b-gray-82/20 flex justify-between border-b font-medium">
								<span>19:15</span>
								<span>8:30</span>
							</div>
							<div class="flex justify-between text-gray-500">
								<span>19 мая, ср</span>
								<span>20 мая, чт</span>
							</div>
							<div class="flex justify-between text-gray-500">
								<span>Москва, Шереметьево</span>
								<span>Пхукет, Пхукет</span>
							</div>
						</div>
						<div class="border-l-gray-82/20 w-2/7 flex flex-col items-end border-l">
							<div><span class="text-28 font-medium">от 21 135 ₽</span></div>
							<div class="flex items-end gap-2">
								<InfoButton />
								<SearchTicketsButton className="h-[37px] tablet:h-12.5 desktop:h-12.5"
									>Найти билеты</SearchTicketsButton
								>
							</div>
						</div>
					</div>
				</li>
			</ul>
			</div>
		</SectionRoot>
		<SectionRoot>
			<MainPageSeoBlock
				title={seoDataFlights.title}
				subTitle={seoDataFlights.subTitle}
				content={seoDataFlights.content}
			></MainPageSeoBlock>
		</SectionRoot>
		<SectionRoot>
			<FlightsNavigationBlock menuData={flightNavItems}></FlightsNavigationBlock>
		</SectionRoot>
		<SectionRoot className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Авиакомпании', href: '/', current: true }
				]}
			/>
		</SectionRoot>
	</MainRoot>
</svelte:boundary>
