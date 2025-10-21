<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import IconArrowTopRight from '../icons/IconArrowTopRight.svelte';
	import IconEnvelope from '../icons/IconEnvelope.svelte';
	import IconTelegram from '../icons/IconTelegram.svelte';
	import IconTelegramBig from '../icons/IconTelegramBig.svelte';
	import IconInfoBubble from '../icons/IconInfoBubble.svelte';
	import IconVK from '../icons/IconVK.svelte';
	import IconDzen from '../icons/IconDzen.svelte';
	import SectionRoot from '../SectionRoot.svelte';
	import { scale } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import { url } from 'inspector';
	import { title } from 'process';
	import { page } from '$app/state';

	let { children }: { children?: Snippet } = $props();

	let selectedMenuItem = $state<string | null>(null);

	const flights = {
		title: 'Авиабилеты',
		items: [
			{ url: '/', title: 'Авиакомпании' },
			{ url: '/', title: 'Страны' },
			{ url: '/', title: 'Города' },
			{ url: '/', title: 'Аэропорты' },
			{ url: '/', title: 'Маршруты' }
		]
	};
	const hotels = {
		title: 'Отели',
		items: [
			{ url: '/', title: 'Отели по странам' },
			{ url: '/', title: 'Отели по городам' }
		]
	};
	const trains = {
		title: 'Ж/Д билеты',
		items: [
			{ url: '/', title: 'Поезда' },
			{ url: '/', title: 'Маршруты' },
			{ url: '/', title: 'Вокзалы' }
		]
	};
	const busses = {
		title: 'Автобусы',
		items: [{ url: '/', title: 'Маршруты' }]
	};
	const howtogo = {
		title: 'Как добраться?',
		items: [{ url: '/', title: 'Маршруты' }]
	};
	const usefull = {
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
	class="bg-footer-bg
	tablet:px-4.75 tablet:pt-4.75
	desktop:px-0 desktop:pt-12.25 desktop:pb-10.25
	flex flex-col gap-2.5 px-4 pb-0 pt-4"
>
	<SectionRoot>
		<div class="desktop:p-7.5 bg-footer-section-bg rounded-default flex justify-between">
			{#each fullMenu as menu}
				{@render menuListTransformer(menu.title, menu.items)}
			{/each}
		</div>
	</SectionRoot>

	<!-- SUBSCRIBE TO NEWS -->
	<SectionRoot className="flex flex-col-reverse gap-2.5 desktop:flex-row-reverse desktop:gap-2">
		<div class="bg-footer-section-bg rounded-default tablet:p-7.5 desktop:basis-2/5 p-5">
			<h2 class="tablet:mb-[17px] desktop:mb-[12px] mb-[14px] text-white">
				Будьте в курсе всех новостей!
			</h2>
			<div class="tablet:flex-row gap-18 flex flex-col items-center justify-between">
				<form action="" method="post" class="relative w-full">
					<input
						class="rounded-default w-fulls h-[59px] w-full py-[7px] pe-[80px] ps-[27px] text-black"
						type="email"
						name="email"
						id="email"
						placeholder="Введите ваш email"
					/>
					<button
						type="submit"
						class="bg-accent-blue absolute right-[7px] top-1/2 flex h-[45px] w-[61px] -translate-y-1/2 items-center justify-center rounded-sm"
						><IconArrowTopRight color="white" /></button
					>
				</form>
				<!-- icons -->
				<div class="self-start tablet:self-center flex basis-auto gap-5">
					<IconTelegramBig />
					<IconVK />
					<IconDzen />
				</div>
			</div>
		</div>
		<!-- IMPORTANT -->
		<div class="bg-footer-section-bg tablet:p-7.5 desktop:basis-3/5 rounded-[13px] p-5">
			<h2 class="mb-4 inline-flex items-center gap-[11px] text-white"><IconInfoBubble /> Важно</h2>
			<p class="desktop:text-sm text-[13px] leading-5 text-white">
				Сервис не осуществляет продажу билетов и не является перевозчиком или туроператором. Вся
				информация на сайте предоставляется исключительно в ознакомительных целях и не является
				публичной офертой. <br /><br />Мы сотрудничаем с официальными партнёрами и агрегаторами,
				предоставляя удобный инструмент для поиска билетов, отелей и трансферов. Окончательное
				оформление, покупка и оплата происходят на сайтах наших партнёров.
			</p>
		</div>
	</SectionRoot>
	<!-- LOGO -->
	<SectionRoot>
		<div
			class="bg-footer-section-bg tablet:px-8.75 tablet:py-6 tablet:flex tablet:items-center tablet:justify-between rounded-[13px] p-5"
		>
			<h2 class="tablet:mb-0 mb-5 text-white">LOGO</h2>
			<div class="tablet:flex-row tablet:gap-8 flex flex-col gap-4">
				<a
					href="/"
					class="flex items-center gap-3 text-lg font-normal text-white"
					aria-label="Telegram-бот"><IconTelegramBig /> Telegram-бот</a
				>
				<a
					href="/"
					class="flex items-center gap-3 text-lg font-normal text-white"
					aria-label="hello@gettrip.com"><IconEnvelope /> hello@gettrip.com</a
				>
			</div>
		</div>
	</SectionRoot>
	<!-- copyright -->
	<SectionRoot className="flex flex-col tablet:block">
		<div class="mb-7.5 tablet:mb-8.75 desktop:mb-0">
			<p class="tablet:text-[15px] desktop:text-sm text-xs">
				© 2019-2025 Gettrip. При цитировании материалов gettrip.com ссылка на сайт обязательна.
				Используя данный веб-сайт, Вы соглашаетесь с тем, что мы сохраняем и используем cookies на
				Вашем устройстве. Политика cookies.
			</p>
		</div>
		<!-- rules -->
		<div class="desktop:flex-row flex flex-col">
			{@render linksToDocs('Политика конфиденциальности', '/')}
			{@render linksToDocs('Правила использования', '/')}
		</div>
	</SectionRoot>
</footer>

{#snippet linksToDocs(title: string, href: string)}
	<a
		{href}
		aria-label={title}
		class="desktop:border-none -mx-4 inline-flex cursor-pointer items-center justify-center gap-2.5 border-y border-y-white/30 p-[19px] text-white"
	>
		{title}
		<IconArrowTopRight
			color="var(--color-white)"
			class="desktop:h-[15px] desktop:w-[15px] h-[27px] w-[27px]"
		/>
	</a>
{/snippet}

{#snippet menuListTransformer(title: string, items: { url: string; title: string }[])}
	{#snippet link(href: string, label: string, title: string)}
		<a
			class="font-normal text-white hover:text-white/80"
			{href}
			aria-label={label}
			aria-current={href === page.url.pathname ? 'page' : undefined}>{title}</a
		>
	{/snippet}
	<!-- desktop version -->
	<div class="tablet:block hidden">
		<h6 class="mb-5">{title}</h6>
		<nav>
			<ol class={`space-y-4.5 ${items.length > 5 ? 'grid grid-cols-2' : ''}`}>
				{#each items as item}
					<li>
						{@render link(item.url, item.title, item.title)}
					</li>
				{/each}
			</ol>
		</nav>
	</div>
	<!-- mobile version -->
	<div class="transition-default bg-footer-section-bg desktop:hidden flex flex-col">
		<button type="button" onclick={() => (selectedMenuItem = title)}>{title}</button>
		<nav>
			{#if selectedMenuItem === title}
				<ol
					class="gap-16.25 flex flex-wrap"
					transition:scale={{
						duration: 500,
						delay: 500,
						opacity: 0.5,
						start: 0.5,
						easing: quintOut
					}}
				>
					{#each items as item}
						<li>
							{@render link(item.url, item.title, item.title)}
						</li>
					{/each}
				</ol>
			{/if}
		</nav>
	</div>
{/snippet}
