<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- website is an external airline URL, not an internal SvelteKit route */
	/* eslint-disable svelte/no-at-html-tags -- description is from trusted CMS source */
	import { page } from '$app/state';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import CondensedSectionGrid from '$lib/components/CondensedSectionGrid.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import * as Icons from '$lib/components/icons';
	import IconAirplane from '$lib/components/icons/AirlinePage/IconAirplane.svelte';
	import IconGlobe from '$lib/components/icons/AirlinePage/IconGlobe.svelte';
	import IconPhone from '$lib/components/icons/AirlinePage/IconPhone.svelte';
	import IconPinPoint from '$lib/components/icons/AirlinePage/IconPinPoint.svelte';
	import IconChevronDown from '$lib/components/icons/IconChevronDown.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import * as Sections from '$lib/components/PremadeSections';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { anchorsButtons } from '$lib/placeholder.data';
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
		data.pageData
			? buildBreadcrumbSchema(
					[
						{ name: 'Главная', path: '/' },
						{ name: 'Авиабилеты', path: '/flights' },
						{ name: 'Авиакомпании', path: '/airlines' },
						{ name: data.pageData.name || '' }
					],
					page.url.origin,
					data.userPrefs?.locale || 'ru'
				)
			: null
	);

	const airlineSchema = $derived(
		data.pageData ? buildAirlineSchema(data.pageData as any, data.userPrefs?.locale || 'ru') : null
	);
	let expandedTextBlock = $state<Record<string, boolean>>({ rules: false, luggage: false });
</script>

{#if data.pageData}
	<SeoHead
		meta={{
			title: `Билеты на самолеты авиакомпании ${data.pageData.name}`,
			description: `Выбирайте авиабилеты авиакомпании ${data.pageData.name} онлайн — прямые рейсы и маршруты с пересадками`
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
			title={`Билеты на самолет ${data.pageData?.name}`}
			subtitle={`Выбирайте авиабилеты ${data.pageData?.name} онлайн — прямые рейсы и маршруты с пересадками доступны ниже. Сравните цены, время в пути и выберите оптимальный вариант перелёта без комиссии. При необходимости вы можете оформить покупку билетов на официальном сайте ${data.pageData?.name} на русском языке или связаться с поддержкой по контактам ниже.`}
			city={{ name: data.pageData?.name || '', iataCode: data.pageData?.iataCode || '' }}
			flightsData={data.flights}
			filters={{ mode: selectedButtonState }}
			userPrefs={data.userPrefs}
			filterButtons={[
				{ label: 'Прямой рейс', value: 'direct' },
				{ label: 'С пересадкой', value: 'transfer' }
			]}
		/>
		<CondensedSectionGrid>
			<Sections.Facts
				sectionId="facts"
				title={`Статистика по ${data.pageData?.name || 'авиакомпании'}`}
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
				title={`Города, в которые летает ${data.pageData?.name || 'авиакомпания'} <span class="text-accent-blue">(${data.cities?.length || 0} городов)</span>`}
				cities={data.cities || []}
			/>

			<Sections.CountriesList
				title={`Страны, в которые летает ${data.pageData?.name || 'авиакомпания'} <span class="text-accent-blue">(${data.countries?.length || 0} стран)</span>`}
				countries={(data.countries || []) as any}
			/>
			<Sections.AirportsList
				sectionId="airports"
				title={`${data.pageData?.name || ''} обслуживает <span class="text-accent-blue">${data.airports?.length || 0} аэропортов</span>`}
				airports={(data.airports || []) as any}
			/>
		</CondensedSectionGrid>

		<!-- Секция правил провоза багажа авиакомпании -->
		<Section.Root>
			{@render airlineRules(
				`Правила провоза багажа и ручной клади в ${data.pageData?.name || 'авиакомпании'}`,
				data.pageData?.airlineLuggageRulesHtml,
				'luggage'
			)}
		</Section.Root>
		<!-- Секция правил авиакомпании -->
		<Section.Root>
			{@render airlineRules(
				`Подробнее об авиакомпании ${data.pageData?.name || 'авиакомпании'}`,
				data.pageData?.airlineDetailsHtml,
				'rules'
			)}
		</Section.Root>
		<!-- Контакты авиакомпании -->
		<Section.Root
			className="bg-section-bg rounded-default p-5 tablet:p-7.5 desktop:py-11.25 desktop:px-10.5 flex flex-col items-center"
		>
			<Section.TitleGroup title={`Контакты авиакомпании ${data.pageData?.name || ''}`} />
			{@render airlineContacts(
				data.pageData?.airlineContact?.website || '',
				data.pageData?.airlineContact?.phone || '',
				data.pageData?.airlineContact?.address || '',
				data.pageData?.airlineContact?.fleet || '0'
			)}
		</Section.Root>
		<Section.Root>
			<FlightsNavigationBlock navigationData={data?.flightNavigation}></FlightsNavigationBlock>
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

{#snippet airlineRules(
	title: string,
	description: any,
	blockId: string,
	fallbackDescription = 'Информация недоступна'
)}
	<div class="grid grid-cols-1 overflow-hidden rounded-default">
		<div class="rounded-default bg-white">
			<div
				class="grid h-[94px] place-content-center rounded-b-default bg-accent-blue p-4 text-center text-[20px] font-medium text-white tablet:h-[102px] tablet:text-23 desktop:text-29"
			>
				{title}
			</div>
			<div class="px-10 py-8">
				{#if description}
					<div
						class={cn(
							'max-h-[230px] overflow-hidden text-sm transition-all [&>p]:mb-2',
							expandedTextBlock[blockId] && 'max-h-full'
						)}
					>
						{@html description}
					</div>
				{:else}
					<p class="text-center text-sm text-gray-500">{fallbackDescription}</p>
				{/if}
			</div>
		</div>
		{#if description}
			<div class="mt-2.5 h-12 overflow-hidden rounded-default bg-white">
				<button
					class="flex h-full w-full cursor-pointer items-center justify-center gap-2"
					onclick={() => (expandedTextBlock[blockId] = !expandedTextBlock[blockId])}
					>Показать ещё <IconChevronDown
						class={cn('text-accent-blue', expandedTextBlock[blockId] && 'rotate-180')}
					/>
				</button>
			</div>
		{/if}
	</div>
{/snippet}

{#snippet airlineContacts(website: string, phone: string, address: string, fleet: string)}
	<div
		class="grid w-full grid-cols-1 place-items-center gap-2.5 tablet:grid-cols-2 desktop:grid-cols-4"
	>
		<!-- website -->
		<div
			class="grid w-full grid-cols-[auto_1fr] place-items-start gap-6.5 rounded-default border border-gray-100 bg-white px-7 py-5 tablet:grid-cols-1"
		>
			<!-- svg icon -->
			<div class="size-[26px] tablet:size-[35px]">
				<IconGlobe class="h-full w-full" />
			</div>
			<!-- title -->
			<div class="flex flex-col items-start justify-center">
				<span class="font-bold">Официальный сайт</span>
				<!-- data from cms -->
				<a href={website || '#'} target="_blank" class="text-accent-blue hover:underline"
					>{website || '-'}</a
				>
			</div>
		</div>
		<!-- Phone -->
		<div
			class="grid w-full grid-cols-[auto_1fr] place-items-start gap-6.5 rounded-default border border-gray-100 bg-white px-7 py-5 tablet:grid-cols-1"
		>
			<!-- svg icon -->
			<div class="size-[26px] tablet:size-[35px]">
				<IconPhone class="h-full w-full" />
			</div>
			<div class="flex flex-col items-start justify-center">
				<!-- title -->
				<span class="font-bold">Телефон</span>
				<!-- data from cms -->
				<a href={`tel:${phone}`} class="text-accent-blue hover:underline">{phone}</a>
			</div>
		</div>
		<!-- Address -->
		<div
			class="grid w-full grid-cols-[auto_1fr] place-items-start gap-6.5 rounded-default border border-gray-100 bg-white px-7 py-5 tablet:grid-cols-1"
		>
			<!-- svg icon -->
			<div class="size-[26px] tablet:size-[35px]">
				<IconPinPoint class="h-full w-full" />
			</div>
			<!-- title -->
			<div class="flex flex-col items-start justify-center">
				<span class="font-bold">Адрес</span>
				<!-- data from cms -->
				<p class="text-accent-blue">{address}</p>
			</div>
		</div>
		<!-- Airplanes Count -->
		<div
			class="grid w-full grid-cols-[auto_1fr] place-items-start gap-6.5 rounded-default border border-gray-100 bg-white px-7 py-5 tablet:grid-cols-1"
		>
			<!-- svg icon -->
			<div class="size-[26px] tablet:size-[35px]">
				<IconAirplane class="h-full w-full" />
			</div>
			<!-- title -->
			<div class="flex flex-col items-start justify-center">
				<span class="font-bold">Имеет в авиапарке</span>
				<!-- data from cms -->
				<p class="text-accent-blue">
					{fleet} единиц техники
				</p>
			</div>
		</div>
	</div>
{/snippet}
