<script lang="ts">
	import type { Snippet } from 'svelte';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import SectionRoot from './SectionRoot.svelte';
	import { mainMenuData } from '$lib/placeholder.data';

	let { children }: { children?: Snippet } = $props();

	interface MenuBlock {
		title: string;
		url: string;
		image: { url: string; alt: string };
		items: { name: string; url: string }[];
	}
</script>

<div
	class="py-3.75 z-100 bg-menu-root-bg absolute top-24 w-full"
	in:slide={{ duration: 300, easing: quintOut, axis: 'y' }}
>
	<SectionRoot>
		<div class="gap-3.75 grid grid-cols-[3fr_1fr]">
			<div class="bg-menu-section-bg rounded-default p-6.25 grid grid-cols-4">
				{#each mainMenuData as data}
					{@render menuBlock(data)}
				{/each}
			</div>
			<div class="gap-3.75 grid h-full grid-rows-2">
				<div class="bg-menu-section-bg rounded-default">Будьте в курсе всех новостей!</div>
				<div class="bg-accent-blue rounded-default">Нужна помощь?</div>
			</div>
		</div>
	</SectionRoot>
</div>

{#snippet menuBlock(menu: MenuBlock)}
	{@render imgCard(menu.title, menu.image.url, menu.image.alt)}
	<ul class="gap-4.5 flex flex-col">
		{#each menu.items as item}
			<li><a href={item.url}>{item.name}</a></li>
		{/each}
	</ul>
{/snippet}

{#snippet imgCard(title: string, imgUrl: string, imgAlt: string)}
	<div class="relative h-[76px]">
		<span class="text-base font-medium">{title}</span>
		<img src={imgUrl} alt={imgAlt} class="absolute inset-0 h-full w-full object-cover" />
	</div>
{/snippet}

<style>
</style>
