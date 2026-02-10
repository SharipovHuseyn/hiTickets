<script lang="ts">
	import { page } from '$app/stores';
	import BaseButton from '$lib/components/BaseButton.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import * as Icons from '$lib/components/icons';
	import InfoButton from '$lib/components/InfoButton.svelte';
	import MainPageSeoBlock from '$lib/components/MainPageSeoBlock.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import SearchTicketsButton from '$lib/components/SearchTicketsButton.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { anchorsButtons, seoDataFlights } from '$lib/placeholder.data';
	import { buildAirlineSchema, buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	let selectedButtonState = $state<string>('direct-flight');

	// SEO schemas
	const breadcrumbSchema = $derived(
		data.airline
			? buildBreadcrumbSchema(
					[
						{ name: 'Главная', path: '/' },
						{ name: 'Авиабилеты', path: '/flights' },
						{ name: 'Авиакомпании', path: '/airlines' },
						{ name: data.airline.name }
					],
					$page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const airlineSchema = $derived(
		data.airline ? buildAirlineSchema(data.airline, data.userPrefs?.locale || 'ru') : null
	);
</script>

{#if data.airline}
	<SeoHead
		meta={{
			title: `Билеты на самолеты ${data.airline.name}`,
			description: `Выбирайте авиабилеты ${data.airline.name} онлайн — прямые рейсы и маршруты с пересадками`
		}}
		siteGlobals={data.siteGlobals}
		locale={data.userPrefs?.locale || 'ru'}
		schemas={[
			...(breadcrumbSchema ? [{ schema: breadcrumbSchema }] : []),
			...(airlineSchema ? [{ schema: airlineSchema }] : [])
		]}
	/>
{/if}

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<MainRoot>
		<Section.Root class="mb-7.5">
			<Section.NavGroup menuItems={anchorsButtons.airlines} />
			<Section.TitleGroup title={`Билеты на самолеты ${data.airline?.name}`} />
			<p class="p3 mx-auto mt-5 max-w-2/3 text-center">
				Выбирайте авиабилеты {data.airline?.name} онлайн — прямые рейсы и маршруты с пересадками доступны
				ниже. Сравните цены, время в пути и выберите оптимальный вариант перелёта без комиссии. При необходимости
				вы можете оформить покупку билетов на официальном сайте {data.airline?.name} на русском языке
				или связаться с поддержкой по контактам ниже.
			</p>
			<div class="mt-5 flex justify-center gap-2.5">
				{#each [{ label: 'Прямой рейс', id: 'direct-flight' }, { label: 'С пересадкой', id: 'with-stop' }] as item}
					<BaseButton
						type="button"
						className={selectedButtonState === item.id ? 'bg-selected-blue' : ''}
						onclick={() => (console.log(item.label), (selectedButtonState = item.id))}
						data-selected={item.id}>{item.label}</BaseButton
					>
				{/each}
			</div>
		</Section.Root>
		<Section.Root>
			<div>
				<ul class="mb-3">
					<li>
						<div class="flex rounded-default bg-white p-7.5">
							<div class="flex w-1/7 flex-col">
								<span>ЛОГО</span>
								<div class="text-sm">
									<span class="font-medium">EasyJet</span>
									<span class="text-gray-500">U2</span>
								</div>
							</div>
							<div class="me-10 flex grow flex-col">
								<div class="flex justify-between border-b border-b-gray-82/20 text-29 font-medium">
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
							<div class="flex w-2/7 flex-col items-end border-l border-l-gray-82/20">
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
		</Section.Root>


		<CondensedSectionGrid>
			<!-- Airline Stats Grid -->
			<Sections.StatsGrid
				sectionId="facts"
				title={`Дешевые авиабилеты в ${city?.name}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${cityInboundData.directRoutes.length}`,
						subtitle: `Код iata ${city?.name}`
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${cityInboundData.airlines.length}`,
						subtitle: `городов летает ${city?.name}`
					},
					{
						Icon: Icons.IconClocks45,
						title: `${cityAirports.length ?? '-'}`,
						subtitle: `стран летает ${city?.name}`
					},
					{
						Icon: Icons.IconClocks45,
						title: `${cityAirports.length ?? '-'}`,
						subtitle: `аэропортов обслуживает ${city?.name}`
					}
				]}
			/>

			<!-- Direct flights to the city -->
			<Sections.CitiesList
				title={`Прямые рейсы в ${city?.name} летают <span class="text-accent-blue">из ${cityInboundData.directRoutes.length} городов</span>`}
				cities={cityInboundData.directRoutes}
			/>

			<!-- List of airlines flying to the city -->
			<Sections.AirlinesList
				sectionId="airlines"
				title={`В ${city?.name} летает <span class="text-accent-blue">${cityInboundData.airlines.length} авиакомпаний</span>`}
				subtitle={cityInboundData.airlines.length > 0
					? `На ${city?.name} можно добраться рейсами более чем ${cityInboundData.airlines.length} авиакомпаний. Среди наиболее востребованных — ${popularAirlines}. Продолжительность перелёта зависит от выбранного маршрута и пересадок. Самый короткий рейс — ${cityInboundData.shortestRoute?.duration} минут, выполняется авиакомпанией ${cityInboundData.shortestRoute?.airline.name} (${cityInboundData.shortestRoute?.airline.code}) по маршруту ${cityInboundData.shortestRoute?.origin.name} — ${cityInboundData.shortestRoute?.destination.name}.`
					: `Загрузка данных об авиакомпаниях...`}
				airlines={cityInboundData.airlines}
			/>

			<!-- Список аэропортов города -->
			<Sections.AirportsList
				sectionId="airports"
				title={city?.name ? `Аэропорты ${city?.name}` : 'Аэропорты'}
				airports={cityAirports}
			/>
		</CondensedSectionGrid>

		<Section.Root>
			<MainPageSeoBlock
				title={seoDataFlights.title}
				subTitle={seoDataFlights.subTitle}
				content={seoDataFlights.content}
			></MainPageSeoBlock>
		</Section.Root>
		<Section.Root>
			<FlightsNavigationBlock navigationData={data.flightNavigation}></FlightsNavigationBlock>
		</Section.Root>
		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Авиакомпании', href: '/', current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
