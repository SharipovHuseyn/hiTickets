<script lang="ts">
	import MenuButton from './MenuButton.svelte';
	import CurrencySelector from './CurrencySelector.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import IconAirplaneSmallUp from '../icons/IconAirplaneSmallUp.svelte';
	import type { Component } from 'svelte';
	import { page } from '$app/state';
	import { cn } from '$lib/utils';
	import CurrencyModal from './CurrencyModal.svelte';
	import { currencyData } from '$lib/utils';
	import { activeCurrency, modalWindowsState } from '$lib/share.svelte';
	import MainMenuFlights from '../MainMenuFlights.svelte';

	interface Props {
		class?: string;
		onMenuClick?: () => void;
	}

	let { class: className = '', onMenuClick }: Props = $props();

	function handleCurrencyTrigger() {
		modalWindowsState.currency.show = !modalWindowsState.currency.show;
	}

	const navLinks = [
		{ url: '/how-to-get', title: 'Как добраться?' },
		{ url: '/flights', title: 'Авиабилеты', icon: IconAirplaneSmallUp },
		{ url: '/hotels', title: 'Отели' },
		{ url: '/trains', title: 'Ж/д билеты' }
	];
</script>

<header class={cn('relative w-full border-b border-white/20 bg-transparent', className)}>
	<div
		class="tablet:h-[95px] tablet:px-5 desktop:max-w-[1200px] mx-auto flex h-[70px] max-w-full items-center justify-between px-4"
	>
		<!-- Logo - h1 for SEO importance -->
		<h1 class="m-0 p-0">
			<a
				href="/"
				aria-label="На главную страницу"
				title="Главная страница"
				class="tablet:text-[34px] block text-29 font-semibold leading-[1.4] text-white no-underline"
			>
				LOGO
			</a>
		</h1>

		<!-- Right section with controls -->
		<div class="gap-13 flex">
			<!-- Desktop navigation (hidden on mobile/tablet) -->
			<nav class="desktop:flex hidden" aria-label="Основная навигация">
				<ul class="m-0 flex list-none items-center gap-2.5 p-0">
					{#each navLinks as item (item.url)}
						<li>
							{@render navLink(item.url, item.title, item.icon)}
						</li>
					{/each}
					<li>
						<!-- Menu button for mobile/tablet -->
						<MenuButton
							showLabel={true}
							onclick={onMenuClick}
							class="tablet:flex hidden"
							aria-label="Открыть меню навигации"
						/>
						<MenuButton
							showLabel={false}
							onclick={onMenuClick}
							class="tablet:hidden flex"
							aria-label="Открыть меню"
						/>
					</li>
				</ul>
			</nav>

			<!-- Right controls block -->
			<div class="flex items-center gap-2" role="group" aria-label="Элементы управления сайтом">
				<div class="relative">
					<CurrencySelector
						currency={activeCurrency.value?.code}
						Icon={activeCurrency.value?.Icon}
						onClick={handleCurrencyTrigger}
						aria-label="Выбор языка и валюты"
					/>
					{#if modalWindowsState.currency.show}
						<CurrencyModal currencies={currencyData} />
					{/if}
				</div>
				<ThemeToggle aria-label="Переключение темы оформления" />
			</div>
		</div>
	</div>
	{#if modalWindowsState.mainMenu.show}
		<MainMenuFlights></MainMenuFlights>
	{/if}
</header>

{#snippet navLink(href: string, title: string, IconComp?: Component)}
	<a
		{href}
		class={cn(
			'rounded-default flex h-10 items-center gap-[9px] whitespace-nowrap border border-white/20 px-4 py-[9px] text-[16px] font-normal leading-[1.4] text-white no-underline transition-all duration-200 hover:border-white/30 hover:bg-white/10 active:bg-white/15',
			href === page.url.pathname &&
				'border-[rgba(255,255,255,0.3)] bg-[rgba(255,255,255,0.17)] backdrop-blur-sm'
		)}
		aria-current={href === page.url.pathname ? 'page' : undefined}
	>
		{#if IconComp}
			<IconComp aria-hidden="true" class="h-4 w-4" />
		{/if}
		<span>{title}</span>
	</a>
{/snippet}

<!-- styles moved inline to Tailwind utility classes -->
