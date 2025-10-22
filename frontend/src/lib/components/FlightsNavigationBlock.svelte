<script lang="ts">
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';

	import { cn } from '$lib/utils';

	import BaseButton from './BaseButton.svelte';
	import IconArrowBottom from './icons/IconArrowBottom.svelte';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';

	interface Props {
		className?: string;
	}

	let { className }: Props = $props();

	let selectedMenuItem = $state<string | null>(null);

	const countries = {
		title: 'Страны',
		button: { label: 'Все страны', url: '/' },

		items: [
			{ url: '/', title: 'Турция' },
			{ url: '/', title: 'Таиланд' },
			{ url: '/', title: 'Италия' },
			{ url: '/', title: 'Франция' },
			{ url: '/', title: 'Германия' },
			{ url: '/', title: 'Чехия' },
			{ url: '/', title: 'Греция' }
		]
	};
	const cities = {
		title: 'Города',
		button: { label: 'Все города', url: '/' },

		items: [
			{ url: '/', title: 'Москва' },
			{ url: '/', title: 'Санкт-Петербург' },
			{ url: '/', title: 'Пхукет' },
			{ url: '/', title: 'Шанхай' },
			{ url: '/', title: 'Анталия' },
			{ url: '/', title: 'Стамбул' },
			{ url: '/', title: 'Сеул' }
		]
	};
	const airlines = {
		title: 'Авиалинии',
		button: { label: 'Все авиалинии', url: '/' },
		items: [
			{ url: '/', title: 'Аэрофлот' },
			{ url: '/', title: 'S7 Airlines' },
			{ url: '/', title: 'Emirates' },
			{ url: '/', title: 'Qatar Airways' },
			{ url: '/', title: 'flydubai' },
			{ url: '/', title: 'Turkish Airlines' },
			{ url: '/', title: 'Победа' }
		]
	};
	const airports = {
		title: 'Аэропорты',
		button: { label: 'Все аэропорты', url: '/' },
		items: [
			{ url: '/', title: 'Шереметьево' },
			{ url: '/', title: 'Домодедово' },
			{ url: '/', title: 'Внуково' },
			{ url: '/', title: 'Жуковский' },
			{ url: '/', title: 'Пулково' },
			{ url: '/', title: 'Кольцово' },
			{ url: '/', title: 'Пашковский' }
		]
	};
	const routes = {
		title: 'Маршруты',
		button: { label: 'Все маршруты', url: '/' },
		items: [
			{ url: '/', title: 'Москва - Сочи' },
			{ url: '/', title: 'Москва - Новосибирск' },
			{ url: '/', title: 'Москва - Калининград' },
			{ url: '/', title: 'Москва - Астана' },
			{ url: '/', title: 'Москва - Махачкала' },
			{ url: '/', title: 'Москва - Ереван' },
			{ url: '/', title: 'Москва - Анталия' }
		]
	};

	const menuList = [countries, cities, airlines, airports, routes];
</script>

<div
	class={cn(
		'tablet:p-7.5 desktop:px-10 desktop:py-8.75 rounded-default dark:bg-section-bg bg-white px-4 py-5',
		className
	)}
>
	<h2 id="title-flights-nav-block" class="desktop:pb-6.25 desktop:mb-6.25 desktop:border-b desktop:border-b-gray-border">
		Навигация по авиаперелетам
	</h2>
	<div class="rounded-default desktop:flex-row desktop:gap-0 flex flex-col justify-between gap-2.5">
		{#each menuList as menu}
			{@render menuListTransformer(menu.title, menu.items, menu.button)}
		{/each}
	</div>
</div>

{#snippet menuListTransformer(
	title: string,
	items: { url: string; title: string }[],
	button: { label: string; url: string }
)}
	{@const isItemSelected = selectedMenuItem === title}
	{#snippet link(href: string, label: string, title: string)}
		<a
			class="font-normal text-accent-blue hover:text-active-blue"
			{href}
			aria-label={label}
			aria-current={href === page.url.pathname ? 'page' : undefined}>{title}</a
		>
	{/snippet}

	<!-- desktop version -->
	<div class="desktop:block hidden">
		<h6 class="mb-5">{title}</h6>
		<nav class="mb-5.5">
			<ol class="space-y-4.5">
				{#each items as item}
					<li>
						{@render link(item.url, item.title, item.title)}
					</li>
				{/each}
			</ol>
		</nav>
		<BaseButton type="link" href={button.url} className="flex gap-2 group"
			><span>{button.label}</span><IconArrowTopRight class="text-group-hover:text-white" color={null}/></BaseButton
		>
	</div>

	<!-- mobile version -->
	<div
		class={cn(
			'transition-default bg-accordion-bg desktop:hidden rounded-default flex min-h-16 flex-col justify-center px-5 py-3',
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
					class="tablet:gap-16.25 tablet:flex-wrap tablet:flex-row flex flex-col"
					transition:slide={{ delay: 250, duration: 300, easing: quintOut }}
				>
					{#each items as item}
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
