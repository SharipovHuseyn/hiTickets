<script lang="ts">
	import { mainMenuData } from '$lib/placeholder.data';
	import { modalWindowsState } from '$lib/share.svelte';
	import type { Snippet } from 'svelte';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import IconDzen from './icons/IconDzen.svelte';
	import IconTelegramBig from './icons/IconTelegramBig.svelte';
	import IconTelegramHuge from './icons/IconTelegramHuge.svelte';
	import IconVK from './icons/IconVK.svelte';
	import InputEmail from './InputEmail.svelte';
	import * as Section from './Section';
	import { cn } from '$lib/utils';

	let { children }: { children?: Snippet } = $props();

	interface MenuBlock {
		title: string;
		url: string;
		image: { url: string; alt: string };
		items: { name: string; url: string }[];
	}

	let emailValue = $state<string>('');
</script>

<div
	class={cn(
		'z-100 bg-menu-root-bg fixed inset-0 max-h-screen overflow-y-auto border-t border-t-gray-200 px-4 pb-4 pt-[86px]',
		'desktop:absolute desktop:top-24 tablet:pt-[95px] desktop:py-3.75 desktop:inset-auto desktop:right-0 desktop:left-0'
	)}
	in:slide={{ duration: 300, easing: quintOut, axis: 'y' }}
>
	<Section.Root>
		<div class="gap-3.75 desktop:grid-cols-[3fr_1fr] grid grid-cols-1">
			<div
				class="bg-menu-section-bg rounded-default p-6.25 desktop:grid-cols-4 grid grid-cols-1 gap-8"
			>
				{#each mainMenuData as data}
					{#if data.title === 'Полезное' || data.title === 'Авиабилеты'}
						{@render menuBlock(data)}
					{/if}
				{/each}
				<div class="flex flex-col justify-between">
					{#each mainMenuData as data}
						{#if data.title === 'Отели' || data.title === 'Автобусы'}
							{@render menuBlock(data)}
						{/if}
					{/each}
				</div>
				<div class="flex flex-col justify-between">
					{#each mainMenuData as data}
						{#if data.title === 'Ж/Д билеты' || data.title === 'Как добраться?'}
							{@render menuBlock(data)}
						{/if}
					{/each}
				</div>
			</div>
			<div class="gap-3.75 grid h-full grid-rows-2">
				<div class="bg-menu-section-bg rounded-default flex flex-col justify-between p-5">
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
					class="bg-accent-blue rounded-default flex cursor-pointer flex-col items-start justify-between p-5"
				>
					<IconTelegramHuge />
					<div class="gap-2.75 flex flex-col text-left text-white">
						<span class="text-22 font-medium">Нужна помощь?</span>
						<span class="text-13">Просто напишите нам в телеграмм</span>
					</div>
				</a>
			</div>
		</div>
	</Section.Root>
</div>

{#snippet menuBlock(menu: MenuBlock)}
	<div class="flex flex-col gap-5">
		{@render imgCard(menu.url, menu.title, menu.image.url, menu.image.alt)}
		<ul class="gap-4.5 flex flex-col">
			{#each menu.items as item}
				<li>
					<a
						href={item.url}
						class="text-menu-text-variable font-normal"
						onclick={() => (modalWindowsState.mainMenu.show = false)}>{item.name}</a
					>
				</li>
			{/each}
		</ul>
	</div>
{/snippet}

{#snippet imgCard(href: string, title: string, imgUrl: string, imgAlt: string)}
	<a {href} class="relative flex h-[76px] items-center justify-center overflow-hidden">
		<span class="z-10 text-base font-medium text-white">{title}</span>
		<img
			src={imgUrl}
			alt={imgAlt}
			class="absolute inset-0 h-full w-full object-cover brightness-50"
		/>
	</a>
{/snippet}

<style>
</style>
