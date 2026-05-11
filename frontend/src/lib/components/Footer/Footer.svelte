<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { AppHref } from '$lib/types/navigation';
	import { cn } from '$lib/utils';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import IconArrowBottom from '../icons/IconArrowBottom.svelte';
	import IconArrowTopRight from '../icons/IconArrowTopRight.svelte';
	import IconDzen from '../icons/IconDzen.svelte';
	import IconEnvelope from '../icons/IconEnvelope.svelte';
	import IconInfoBubble from '../icons/IconInfoBubble.svelte';
	import IconTelegramBig from '../icons/IconTelegramBig.svelte';
	import IconVK from '../icons/IconVK.svelte';
	import * as Section from '../Section';

	let selectedMenuItem = $state<string | null>(null);

	let { data } = $props();

	const flights: { title: string; items: { url: AppHref; title: string }[] } = {
		title: 'Авиабилеты',
		items: [
			{ url: '/', title: 'Авиакомпании' },
			{ url: '/', title: 'Страны' },
			{ url: '/', title: 'Города' },
			{ url: '/', title: 'Аэропорты' },
			{ url: '/', title: 'Маршруты' }
		]
	};
	const hotels: { title: string; items: { url: AppHref; title: string }[] } = {
		title: 'Отели',
		items: [
			{ url: '/', title: 'Отели по странам' },
			{ url: '/', title: 'Отели по городам' }
		]
	};
	const trains: { title: string; items: { url: AppHref; title: string }[] } = {
		title: 'Ж/Д билеты',
		items: [
			{ url: '/', title: 'Поезда' },
			{ url: '/', title: 'Маршруты' },
			{ url: '/', title: 'Вокзалы' }
		]
	};
	const busses: { title: string; items: { url: AppHref; title: string }[] } = {
		title: 'Автобусы',
		items: [{ url: '/', title: 'Маршруты' }]
	};
	const howtogo: { title: string; items: { url: AppHref; title: string }[] } = {
		title: 'Как добраться?',
		items: [{ url: '/', title: 'Маршруты' }]
	};
	const usefull: { title: string; items: { url: AppHref; title: string }[] } = {
		title: 'Полезное',
		items: [
			{ url: '/', title: 'О сервисе' },
			{ url: '/', title: 'Реклама' },
			{ url: '/', title: 'Журнал' },
			{ url: '/', title: 'Способы оплаты' },
			{ url: '/', title: 'Вакансии' },
			{ url: '/', title: 'Наши партнёры' },
			{ url: '/', title: 'Контакты' }
		]
	};
	const fullMenu = [flights, hotels, trains, busses, howtogo, usefull];
</script>

<footer
	class="dark: flex
	flex-col gap-2.5
	bg-footer-bg px-4 pt-4
	pb-0 tablet:px-4.75 tablet:pt-4.75 desktop:px-0 desktop:pt-12.25 desktop:pb-10.25"
>
	<Section.Root>
		<div
			class="flex flex-col justify-between gap-2.5 rounded-default desktop:flex-row desktop:gap-0 desktop:bg-footer-section-bg desktop:p-7.5"
		>
			{#each fullMenu as menu (menu.title)}
				{@render menuListTransformer(menu.title, menu.items)}
			{/each}
		</div>
	</Section.Root>

	<!-- SUBSCRIBE TO NEWS -->
	<Section.Root className="flex flex-col-reverse gap-2.5 desktop:flex-row-reverse desktop:gap-2">
		<div class="rounded-default bg-footer-section-bg p-5 tablet:p-7.5 desktop:basis-2/5">
			<h2 class="mb-3.5 text-white tablet:mb-[17px] desktop:mb-3">Будьте в курсе всех новостей!</h2>
			<div
				class="flex flex-col items-center justify-between gap-18 tablet:flex-row desktop:flex-col"
			>
				<form action="" method="post" class="relative w-full">
					<input
						class="w-fulls h-[59px] w-full rounded-default py-[7px] ps-[27px] pe-20 text-black"
						type="email"
						name="email"
						id="email"
						placeholder="Введите ваш email"
					/>
					<button
						type="submit"
						class="absolute top-1/2 right-[7px] flex h-[45px] w-[61px] -translate-y-1/2 items-center justify-center rounded-sm bg-accent-blue"
						><IconArrowTopRight color="white" /></button
					>
				</form>
				<!-- icons -->
				<div class="flex basis-auto gap-5 self-start tablet:self-center desktop:self-start">
					<IconTelegramBig />
					<IconVK />
					<IconDzen />
				</div>
			</div>
		</div>

		<!-- IMPORTANT -->
		<div class="rounded-[13px] bg-footer-section-bg p-5 tablet:p-7.5 desktop:basis-3/5">
			<h2 class="mb-4 inline-flex items-center gap-[11px] text-white"><IconInfoBubble /> Важно</h2>
			<p class="text-13 leading-5 text-white desktop:text-sm">
				{data?.important?.description}
			</p>
		</div>
	</Section.Root>
	<!-- LOGO -->
	<Section.Root>
		<div
			class="rounded-[13px] bg-footer-section-bg p-5 tablet:flex tablet:items-center tablet:justify-between tablet:px-8.75 tablet:py-6"
		>
			<a href={resolve('/')} aria-label="На главную страницу" title="Главная страница">
				<img src="/logo.svg" alt="LOGO" class="h-8 w-auto" />
			</a>
			<div class="flex flex-col gap-4 tablet:flex-row tablet:gap-8">
				<a
					href={resolve('/')}
					class="flex items-center gap-3 text-lg font-normal text-white"
					aria-label="Telegram-бот"><IconTelegramBig /> Telegram-бот</a
				>
				<a
					href={resolve('/')}
					class="flex items-center gap-3 text-lg font-normal text-white"
					aria-label="hello@gettrip.com"><IconEnvelope /> hello@gettrip.com</a
				>
			</div>
		</div>
	</Section.Root>
	<!-- copyright -->
	<Section.Root className="flex flex-col tablet:block">
		<div class="mb-7.5 tablet:mb-8.75 desktop:mb-0">
			<p class="text-xs text-white tablet:text-[15px] desktop:text-sm">
				{data?.copyright?.description}
			</p>
		</div>
		<!-- rules -->
		<div class="flex flex-col desktop:flex-row">
			{@render linksToDocs('Политика конфиденциальности', '/')}
			{@render linksToDocs('Правила использования', '/')}
		</div>
	</Section.Root>
</footer>

{#snippet linksToDocs(title: string, href: AppHref)}
	<a
		href={resolve(href as any)}
		aria-label={title}
		class="-mx-4 inline-flex cursor-pointer items-center justify-center gap-2.5 border-y border-y-white/30 p-[19px] text-white desktop:border-none"
	>
		{title}
		<IconArrowTopRight
			color="var(--color-white)"
			class="h-[27px] w-[27px] desktop:h-[15px] desktop:w-[15px]"
		/>
	</a>
{/snippet}

{#snippet menuListTransformer(title: string, items: { url: AppHref; title: string }[])}
	{@const isItemSelected = selectedMenuItem === title}
	{#snippet link(href: AppHref, label: string, title: string)}
		<a
			class="font-normal text-white hover:text-white/80"
			href={resolve(href as any)}
			aria-label={label}
			aria-current={resolve(href as any) === page.url.pathname ? 'page' : undefined}>{title}</a
		>
	{/snippet}

	<!-- desktop version -->
	<div class="hidden desktop:block">
		<h6 class="mb-5 text-white">{title}</h6>
		<nav>
			<ol class={cn('space-y-4.5', items.length > 5 && 'grid grid-cols-2')}>
				{#each items as item (item.title)}
					<li>
						{@render link(item.url, item.title, item.title)}
					</li>
				{/each}
			</ol>
		</nav>
	</div>

	<!-- mobile version -->
	<div
		class={cn(
			'transition-default flex min-h-16 flex-col justify-center rounded-default bg-footer-section-bg px-5 py-3 desktop:hidden',
			isItemSelected && 'bg-footer-accordion-active-bg'
		)}
	>
		<button
			type="button"
			class="flex items-center justify-between"
			onclick={() => (isItemSelected ? (selectedMenuItem = null) : (selectedMenuItem = title))}
			><span class="text-white">{title}</span>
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
					{#each items as item (item.title)}
						<li class="py-4.25">
							{@render link(item.url, item.title, item.title)}
						</li>
					{/each}
				</ol>
			</nav>
		{/if}
	</div>
{/snippet}
