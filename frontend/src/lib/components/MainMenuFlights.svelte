<script lang="ts">
	import { mainMenuData } from '$lib/placeholder.data';
	import { modalWindowsState } from '$lib/share.svelte';
	import type { Snippet } from 'svelte';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import { resolve } from '$app/paths';
	import IconDzen from './icons/IconDzen.svelte';
	import IconTelegramBig from './icons/IconTelegramBig.svelte';
	import IconTelegramHuge from './icons/IconTelegramHuge.svelte';
	import IconVK from './icons/IconVK.svelte';
	import InputEmail from './InputEmail.svelte';
	import * as Section from './Section';
	import { cn } from '$lib/utils';
	import IconChevronDown from './icons/IconChevronDown.svelte';
	import { MediaQuery } from 'svelte/reactivity';

	const tablet = new MediaQuery('(min-width: 768px)');
	const desktop = new MediaQuery('(min-width: 1600px)');
	console.log('tablet', tablet.current);
	console.log('desktop', desktop.current);

	let { children }: { children?: Snippet } = $props();

	interface MenuBlock {
		title: string;
		url: string;
		image: { url: string; alt: string };
		items: { name: string; url: string }[];
	}

	let emailValue = $state<string>('');

	let opened = $state<Record<string, boolean>>({});
	const toggle = (title: string) => {
		const next = { ...opened };
		next[title] = !next[title];
		opened = next;
	};
</script>

<div
	class={cn(
		'fixed inset-0 z-100 max-h-screen overflow-y-auto border-t border-t-gray-200 bg-menu-root-bg px-4 pt-[86px] pb-4',
		'tablet:pt-[95px] desktop:absolute desktop:inset-auto desktop:top-24 desktop:right-0 desktop:left-0 desktop:py-3.75'
	)}
	in:slide={{ duration: 300, easing: quintOut, axis: 'y' }}
>
	<Section.Root>
		<div class="grid grid-cols-1 gap-3.75 desktop:grid-cols-[3fr_1fr]">
			<div
				class="grid grid-cols-1 gap-3.75 rounded-default bg-menu-section-bg p-6.25 tablet:gap-8 desktop:grid-cols-4"
			>
				{#each mainMenuData as data}
					{#if data.title === 'Полезное' || data.title === 'Авиабилеты'}
						{@render menuBlock(data)}
					{/if}
				{/each}
				<div
					class="flex flex-col justify-between gap-3.75 tablet:flex-row tablet:gap-5 desktop:flex-col"
				>
					{#each mainMenuData as data}
						{#if data.title === 'Отели' || data.title === 'Автобусы'}
							{@const menuBlockClass = data.title === 'Отели' ? 'flex-1' : ''}
							{@render menuBlock(data, menuBlockClass)}
						{/if}
					{/each}
				</div>
				<div
					class="flex flex-col justify-between gap-3.75 tablet:flex-row tablet:gap-5 desktop:flex-col"
				>
					{#each mainMenuData as data}
						{#if data.title === 'Ж/Д билеты' || data.title === 'Как добраться?'}
							{@const menuBlockClass = data.title === 'Ж/Д билеты' ? 'flex-1' : ''}
							{@render menuBlock(data, menuBlockClass)}
						{/if}
					{/each}
				</div>
			</div>
			<div class="grid h-full grid-rows-2 gap-3.75">
				<div class="flex flex-col justify-between rounded-default bg-menu-section-bg p-5">
					<span class="text-lg font-medium">Будьте в курсе всех новостей!</span>
					<InputEmail bind:value={emailValue} />
					<div class="flex gap-5">
						<a
							href="http://telegram.org"
							target="_blank"
							rel="noopener noreferrer"
							class="cursor-pointer"><IconTelegramBig /></a
						>
						<a href="http://vk.ru" target="_blank" rel="noopener noreferrer" class="cursor-pointer"
							><IconVK /></a
						>
						<a
							href="http://dzen.ru"
							target="_blank"
							rel="noopener noreferrer"
							class="cursor-pointer"><IconDzen /></a
						>
					</div>
				</div>
				<a
					href="https://telegram.org"
					target="_blank"
					rel="noopener noreferrer"
					class="flex cursor-pointer flex-col items-start justify-between rounded-default bg-accent-blue p-5"
				>
					<IconTelegramHuge />
					<div class="flex flex-col gap-2.75 text-left text-white">
						<span class="text-22 font-medium">Нужна помощь?</span>
						<span class="text-13">Просто напишите нам в телеграмм</span>
					</div>
				</a>
			</div>
		</div>
	</Section.Root>
</div>

{#snippet menuBlock(menu: MenuBlock, className?: string)}
	<div class={cn('flex flex-col gap-5', className)}>
		{@render imgCard(menu.title, menu.image.url, menu.image.alt)}
		{#if opened[menu.title] && !tablet.current}
			<ul class="grid grid-cols-1 gap-4.5 tablet:grid-cols-3 tablet:gap-5.25 desktop:grid-cols-1">
				{#each menu.items as item}
					<li
						class="flex h-14 items-center border-b border-b-gray-200 tablet:h-[59px] tablet:items-center tablet:justify-start desktop:h-fit desktop:border-none"
					>
						<a
							href={resolve(item.url as any)}
							class="font-normal text-menu-text-variable"
							onclick={() => (modalWindowsState.mainMenu.show = false)}>{item.name}</a
						>
					</li>
				{/each}
			</ul>
		{:else if tablet.current}
			<ul class="grid grid-cols-1 gap-4.5 tablet:grid-cols-3 tablet:gap-5.25 desktop:grid-cols-1">
				{#each menu.items as item}
					<li
						class="flex h-14 items-center border-b border-b-gray-200 tablet:h-[59px] tablet:items-center tablet:justify-start desktop:h-fit desktop:border-none"
					>
						<a
							href={resolve(item.url as any)}
							class="font-normal text-menu-text-variable"
							onclick={() => (modalWindowsState.mainMenu.show = false)}>{item.name}</a
						>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
{/snippet}

{#snippet imgCard(title: string, imgUrl: string, imgAlt: string)}
	<button
		class="relative flex h-15 items-center justify-between overflow-hidden rounded-default px-7 tablet:h-[76px] tablet:justify-center tablet:px-0"
		aria-label={title}
		onclick={() => toggle(title)}
	>
		<span class="z-10 text-base font-medium text-white">{title}</span>
		<IconChevronDown
			class={cn(
				'z-10 text-white transition-transform tablet:hidden',
				opened[title] && 'rotate-180'
			)}
		/>
		<img
			src={imgUrl}
			alt={imgAlt}
			class="absolute inset-0 h-full w-full object-cover brightness-50"
		/>
	</button>
{/snippet}
