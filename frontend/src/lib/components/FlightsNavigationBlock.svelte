<script lang="ts">
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import type {
		FlightNavigationData,
		NavigationMenuItem,
		RoutesNavigationItem
	} from '$lib/server/cms/flights-types';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';

	import { cn } from '$lib/utils';

	import BaseButton from './BaseButton.svelte';
	import IconArrowBottom from './icons/IconArrowBottom.svelte';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';

	interface MenuSection {
		title: string;
		items: Array<{ url: Pathname; title: string }>;
		button: { label: string; url: Pathname };
	}

	interface Props {
		className?: string;
		navigationData: FlightNavigationData | null;
	}

	let { className, navigationData }: Props = $props();

	let selectedMenuItem = $state<string | null>(null);

	function isNavigationItemComplete(
		item: NavigationMenuItem
	): item is NavigationMenuItem & { iataCode: string; name: string } {
		return typeof item.iataCode === 'string' && typeof item.name === 'string';
	}

	function toCountryItem(item: NavigationMenuItem): { url: Pathname; title: string } | null {
		if (!isNavigationItemComplete(item)) {
			return null;
		}

		return {
			url: `/countries/${item.iataCode.toLowerCase()}/flights`,
			title: item.name
		};
	}

	function toCityItem(item: NavigationMenuItem): { url: Pathname; title: string } | null {
		if (!isNavigationItemComplete(item)) {
			return null;
		}

		return {
			url: `/cities/${item.iataCode.toLowerCase()}/flights`,
			title: item.name
		};
	}

	function toAirlineItem(item: NavigationMenuItem): { url: Pathname; title: string } | null {
		if (!isNavigationItemComplete(item)) {
			return null;
		}

		return {
			url: `/airlines/${item.iataCode.toLowerCase()}/flights`,
			title: item.name
		};
	}

	function toAirportItem(item: NavigationMenuItem): { url: Pathname; title: string } | null {
		if (!isNavigationItemComplete(item)) {
			return null;
		}

		return {
			url: `/airports/${item.iataCode.toLowerCase()}/flights`,
			title: item.name
		};
	}

	function toRouteItem(route: RoutesNavigationItem): { url: Pathname; title: string } | null {
		if (!isNavigationItemComplete(route.origin) || !isNavigationItemComplete(route.destination)) {
			return null;
		}

		return {
			url: `/flights/routes/${route.origin.iataCode.toLowerCase()}/${route.destination.iataCode.toLowerCase()}`,
			title: `${route.destination.name} — ${route.origin.name}`
		};
	}

	function compactItems<T>(items: Array<T | null>): T[] {
		return items.filter((item): item is T => item !== null);
	}

	const menuSections = $derived<MenuSection[]>(
		navigationData
			? [
					{
						title: 'Страны',
						items: compactItems(navigationData.countries.slice(0, 7).map(toCountryItem)),
						button: { label: 'Все страны', url: '/countries' }
					},
					{
						title: 'Города',
						items: compactItems(navigationData.cities.slice(0, 7).map(toCityItem)),
						button: { label: 'Все города', url: '/cities' }
					},
					{
						title: 'Авиакомпании',
						items: compactItems(navigationData.airlines.slice(0, 7).map(toAirlineItem)),
						button: { label: 'Все авиакомпании', url: '/airlines' }
					},
					{
						title: 'Аэропорты',
						items: compactItems(navigationData.airports.slice(0, 7).map(toAirportItem)),
						button: { label: 'Все аэропорты', url: '/airports' }
					},
					{
						title: 'Популярные маршруты',
						items: compactItems(navigationData.routes.slice(0, 7).map(toRouteItem)),
						button: { label: 'Все маршруты', url: '/flights/routes' }
					}
				]
			: []
	);
</script>

<div
	class={cn(
		'rounded-default bg-section-bg px-4 py-5 tablet:p-7.5 desktop:px-10 desktop:py-8.75',
		className
	)}
>
	<h2
		id="title-flights-nav-block"
		class="desktop:mb-6.25 desktop:border-b desktop:border-b-gray-border desktop:pb-6.25"
	>
		Навигация по авиаперелетам
	</h2>
	{#if menuSections.length > 0}
		<div
			class="flex flex-col justify-between gap-2.5 rounded-default desktop:flex-row desktop:gap-0"
		>
			{#each menuSections as menu (menu.title)}
				{@render menuListTransformer(menu.title, menu.items, menu.button)}
			{/each}
		</div>
	{:else}
		<p class="text-secondary-text">Загрузка данных навигации...</p>
	{/if}
</div>

{#snippet menuListTransformer(
	title: string,
	items: { url: Pathname; title: string }[],
	button: { label: string; url: Pathname }
)}
	{@const isItemSelected = selectedMenuItem === title}
	{#snippet link(href: Pathname, label: string, title: string)}
		<a
			class="font-normal text-accent-blue hover:text-active-blue"
			{href}
			aria-label={label}
			aria-current={href === page.url.pathname ? 'page' : undefined}>{title}</a
		>
	{/snippet}

	<!-- desktop version -->
	<div class="hidden desktop:block">
		<h6 class="mb-5">{title}</h6>
		<nav class="mb-5.5">
			<ol class="space-y-4.5">
				{#each items as item (item.url)}
					<li>
						{@render link(item.url, item.title, item.title)}
					</li>
				{/each}
			</ol>
		</nav>
		<BaseButton type="link" href={button.url} className="flex gap-2 group"
			><span>{button.label}</span><IconArrowTopRight
				class="text-group-hover:text-white"
			/></BaseButton
		>
	</div>

	<!-- mobile version -->
	<div
		class={cn(
			'transition-default flex min-h-16 flex-col justify-center rounded-default bg-accordion-bg px-5 py-3 desktop:hidden',
			''
		)}
	>
		<button
			type="button"
			class="flex items-center justify-between"
			onclick={() => (isItemSelected ? (selectedMenuItem = null) : (selectedMenuItem = title))}
			><span>{title}</span>
			<span
				class="transition-default flex h-10 w-10 items-center justify-center text-white {isItemSelected
					? 'rotate-180'
					: ''}"
			>
				<IconArrowBottom class="desktop:hidden" fill="white" />
			</span></button
		>
		{#if selectedMenuItem === title}
			<nav>
				<ol
					class="flex flex-col tablet:flex-row tablet:flex-wrap tablet:gap-16.25"
					transition:slide={{ delay: 250, duration: 300, easing: quintOut }}
				>
					{#each items as item (item.url)}
						<li class="py-4.25">
							{@render link(item.url, item.title, item.title)}
						</li>
					{/each}
				</ol>
			</nav>
			<BaseButton type="link" href={button.url} className="flex gap-2"
				><span>{button.label}</span><IconArrowTopRight /></BaseButton
			>
		{/if}
	</div>
{/snippet}
