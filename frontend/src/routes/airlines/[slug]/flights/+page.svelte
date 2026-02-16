<script lang="ts">
	import { page } from '$app/state';
	import BaseButton from '$lib/components/BaseButton.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import * as Icons from '$lib/components/icons';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import InfoButton from '$lib/components/InfoButton.svelte';
	import MainPageSeoBlock from '$lib/components/MainPageSeoBlock.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import SearchTicketsButton from '$lib/components/SearchTicketsButton.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { anchorsButtons, seoDataFlights } from '$lib/placeholder.data';
	import { cn } from '$lib/utils';
	import { buildAirlineSchema, buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import type { PageData } from './$types';

	interface Props {
		data: PageData;
	}

	let { data }: Props = $props();

	let selectedButtonState = $state<string>('direct');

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
					page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const airlineSchema = $derived(
		data.airline ? buildAirlineSchema(data.airline, data.userPrefs?.locale || 'ru') : null
	);
	let baseTextHeight = $state<number>(230);
	let expandedTextBlock = $state<Record<string, boolean>>({ rules: false, luggage: false });
</script>

{#if data.airline}
	<SeoHead
		meta={{
			title: `Билеты на самолеты авиакомпании ${data.airline.name}`,
			description: `Выбирайте авиабилеты авиакомпании ${data.airline.name} онлайн — прямые рейсы и маршруты с пересадками`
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
		</Section.Root>
		<Sections.FlightsTickets
			title={`Билеты на самолет ${data.airline?.name}`}
			subtitle={`Выбирайте авиабилеты ${data.airline?.name} онлайн — прямые рейсы и маршруты с пересадками доступны ниже. Сравните цены, время в пути и выберите оптимальный вариант перелёта без комиссии. При необходимости вы можете оформить покупку билетов на официальном сайте ${data.airline?.name} на русском языке или связаться с поддержкой по контактам ниже.`}
			flightsData={data.flights}
			filters={{ mode: selectedButtonState }}
			userGeo={data.userGeo}
			userPrefs={data.userPrefs}
			sectionId="flights-tickets"
			filterButtons={[
				{ label: 'Прямой рейс', value: 'direct' },
				{ label: 'С пересадкой', value: 'transfer' }
			]}
		/>
		<CondensedSectionGrid>
			<Sections.Facts
				sectionId="facts"
				title={`Статистика по ${data.airline?.name || 'авиакомпании'}`}
				items={[
					{
						Icon: Icons.IconAirplane45,
						title: `${data.stats?.totalFlightsCount || 0}`,
						subtitle: 'Всего рейсов'
					},
					{
						Icon: Icons.IconRouteAndPoints,
						title: `${data.stats?.directFlightsCount || 0}`,
						subtitle: 'Прямых рейсов'
					},
					{
						Icon: Icons.IconClocks45,
						title: `${data.stats?.transferFlightsCount || 0}`,
						subtitle: 'Рейсов с пересадками'
					},
					{
						Icon: Icons.IconClocks45,
						title: `${data.stats?.airportsCount || 0}`,
						subtitle: 'Аэропортов в маршрутах'
					}
				]}
			/>

			<Sections.CitiesList
				title={`Города, в которые летает ${data.airline?.name || 'авиакомпания'} <span class="text-accent-blue">(${data.cities?.length || 0} городов)</span>`}
				cities={data.cities || []}
			/>

			<Sections.AirportsList
				sectionId="airports"
				title={`Аэропорты по маршрутам ${data.airline?.name || ''}`}
				airports={(data.airports || []) as any}
			/>
			<Sections.CountriesList
				title={`Страны, в которые летает ${data.airline?.name || 'авиакомпания'} <span class="text-accent-blue">(${data.countries?.length || 0} стран)</span>`}
				countries={(data.countries || []) as any}
			/>
		</CondensedSectionGrid>

		<Section.Root>
			{@render airlineRules(
				`Правила провоза багажа и ручной клади в ${data.airline?.name || 'авиакомпании'}`,
				data.airline?.airlineLuggageRulesHtml,
				'luggage'
			)}
		</Section.Root>
		<Section.Root>
			{@render airlineRules(
				`Подробнее об авиакомпании ${data.airline?.name || 'авиакомпании'}`,
				data.airline?.airlineDetailsHtml,
				'rules'
			)}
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

{#snippet airlineRules(title: string, description: any, blockId: string)}
	<div class="grid grid-cols-1 overflow-hidden rounded-default">
		<div class="rounded-default bg-white">
			<div
				class="grid h-[94px] place-content-center rounded-b-default bg-accent-blue text-center text-[20px] font-medium text-white tablet:h-[102px] tablet:text-23 desktop:text-29"
			>
				{title}
			</div>
			<div class="px-10 py-8">
				<div
					class={cn(
						'max-h-[230px] overflow-hidden text-sm transition-all [&>p]:mb-2',
						expandedTextBlock[blockId] && 'max-h-full'
					)}
				>
					{@html description}
				</div>
			</div>
		</div>
		<div class="mt-2.5 h-12 overflow-hidden rounded-default bg-white">
			<button
				class="flex h-full w-full cursor-pointer items-center justify-center gap-2"
				onclick={() => (expandedTextBlock[blockId] = !expandedTextBlock[blockId])}
				>Показать ещё <IconChevronDown
					class={cn('text-accent-blue', expandedTextBlock[blockId] && 'rotate-180')}
				/>
			</button>
		</div>
	</div>
{/snippet}
