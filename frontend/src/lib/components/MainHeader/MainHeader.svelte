<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { activeCurrency, modalWindowsState } from '$lib/share.svelte';
	import { cn, currencyData } from '$lib/utils';
	import type { Component } from 'svelte';
	import IconAirplaneSmallUp from '../icons/IconAirplaneSmallUp.svelte';
	import MainMenuFlights from '../MainMenuFlights.svelte';
	import CurrencyModal from './CurrencyModal.svelte';
	import CurrencySelector from './CurrencySelector.svelte';
	import MenuButton from './MenuButton.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import IconNavArrow from '../icons/IconNavArrow.svelte';
	import IconHotels from '../icons/IconHotels.svelte';
	import IconRailways from '../icons/IconRailways.svelte';

	interface Props {
		class?: string;
		onMenuClick?: () => void;
		onCurrencyClick?: () => void;
	}

	let { class: className = '', onMenuClick, onCurrencyClick }: Props = $props();

	const flightUrls = [
		'/flights',
		'/cities',
		'/countries',
		'/airlines',
		'/airports',
		'/routes',
		'/countries/'
	];
	const railUrls = ['/railways', '/railways/routes', '/railways/stations', '/railways/trains'];
	const hotelsUrls = ['/hotels', '/hotel-deals', '/hotel-chains'];

	const menuUrlMap: Record<string, string[]> = {
		'/flights': flightUrls,
		'/hotels': hotelsUrls,
		'/trains': railUrls
	};

	function isActiveMenu(url: string, currentPath: string): boolean {
		const urlList = menuUrlMap[url];
		if (urlList) {
			// Точное совпадение с предопределенным списком
			if (urlList.includes(currentPath)) {
				return true;
			}

			// Проверка динамических маршрутов вида /:category/:slug/endpoint
			// Например: /airlines/v8/flights, /cities/moscow/flights и т.д.
			const dynamicPattern = /^\/[a-z-]+\/[a-z0-9-]+\/(flights|railways|hotels)$/i;
			if (dynamicPattern.test(currentPath)) {
				const endpointMatch = currentPath.match(/\/(flights|railways|hotels)$/i);
				if (endpointMatch) {
					const endpoint = `/${endpointMatch[1].toLowerCase()}`;
					return endpoint === url;
				}
			}
		}
		return url === currentPath;
	}

	const navLinks = [
		{
			url: '/how-to-get',
			title: 'Как добраться?',
			icon: IconNavArrow
		},
		{ url: '/flights', title: 'Авиабилеты', icon: IconAirplaneSmallUp },
		{ url: '/hotels', title: 'Отели', icon: IconHotels },
		{ url: '/trains', title: 'Ж/д билеты', icon: IconRailways }
	];
</script>

<header
	class={cn(
		'relative w-full border-b border-white/20 bg-transparent',
		modalWindowsState.mainMenu.show && 'bg-menu-root-bg',
		className
	)}
>
	<div
		class={cn(
			'mx-auto flex h-[70px] max-w-full items-center justify-between px-4',
			'tablet:h-[95px] tablet:px-5 desktop:max-w-[1200px]',
			modalWindowsState.mainMenu.show &&
				'fixed top-0 right-0 left-0 z-101 bg-menu-root-bg desktop:static'
		)}
	>
		<!-- Logo - h1 for SEO importance -->
		<h1 class="m-0 p-0">
			<a
				href={resolve('/')}
				aria-label="На главную страницу"
				title="Главная страница"
				class={cn(
					'block text-29 leading-[1.4] font-semibold text-white no-underline transition-all tablet:text-[34px]',
					modalWindowsState.mainMenu.show && 'text-menu-text-variable'
				)}
			>
				<img src="/logo.svg" alt="LOGO" class="h-8 w-auto" />
			</a>
		</h1>

		<!-- Right section with controls -->
		<div class="flex h-10 gap-13 tablet:h-[50px] desktop:h-10">
			<!-- Desktop navigation (hidden on mobile/tablet) -->
			<nav class="hidden h-full desktop:flex" aria-label="Основная навигация">
				<ul class="m-0 flex list-none items-center gap-2.5 p-0">
					{#each navLinks as item (item.url)}
						<li>
							{@render navLink(
								item.url,
								item.title,
								isActiveMenu(item.url, page.url.pathname),
								item.icon
							)}
						</li>
					{/each}
					<li>
						<!-- Menu button for mobile/tablet -->
						<MenuButton
							showLabel={true}
							onclick={onMenuClick}
							class="hidden tablet:flex"
							aria-label="Открыть меню навигации"
						/>
					</li>
				</ul>
			</nav>

			<!-- Right controls block -->
			<div
				class="flex h-full items-center gap-2"
				role="group"
				aria-label="Элементы управления сайтом"
			>
				<div class="relative h-full">
					<CurrencySelector
						currency={activeCurrency.value?.code}
						Icon={activeCurrency.value?.Icon}
						onClick={onCurrencyClick}
						aria-label="Выбор языка и валюты"
					/>
					{#if modalWindowsState.currency.show}
						<CurrencyModal currencies={currencyData} />
					{/if}
				</div>
				<ThemeToggle aria-label="Переключение темы оформления" />
				<MenuButton
					showLabel={true}
					onclick={onMenuClick}
					class="flex desktop:hidden"
					aria-label="Открыть меню навигации"
				/>
			</div>
		</div>
	</div>
	{#if modalWindowsState.mainMenu.show}
		<MainMenuFlights></MainMenuFlights>
	{/if}
</header>

{#snippet navLink(href: string, title: string, isActive: boolean, IconComp?: Component)}
	<a
		{href}
		class={cn(
			'flex h-10 items-center gap-[9px] rounded-default border border-white/20 px-4 py-[9px] text-[16px] leading-[1.4] font-normal whitespace-nowrap text-white no-underline',
			'transition-all duration-200 hover:border-white/30 hover:bg-white/10 active:bg-white/15',
			isActive && 'border-[rgba(255,255,255,0.3)] bg-[rgba(255,255,255,0.17)] backdrop-blur-sm',
			modalWindowsState.mainMenu.show &&
				'border-menu-text-variable/20 text-menu-text-variable hover:border-menu-text-variable/30 hover:bg-menu-text-variable/10 active:bg-menu-text-variable/15'
		)}
		aria-current={isActive ? 'page' : undefined}
	>
		{#if IconComp && isActive}
			<IconComp
				aria-hidden="true"
				class="h-4 w-4"
				color={modalWindowsState.mainMenu.show ? 'var(--color-menu-text-variable)' : 'white'}
			/>
		{/if}
		<span>{title}</span>
	</a>
{/snippet}
