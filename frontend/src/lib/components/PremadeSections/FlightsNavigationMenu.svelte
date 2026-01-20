<script lang="ts">
	import { page } from '$app/state';
	import * as Section from '$lib/components/Section';
	import { cn } from '$lib/utils';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import BaseButton from '../BaseButton.svelte';
	import IconArrowBottom from '../icons/IconArrowBottom.svelte';
	import IconArrowTopRight from '../icons/IconArrowTopRight.svelte';

	interface Props {
		className?: string;
		menuData: any[];
	}

	let { className, menuData }: Props = $props();

	let selectedMenuItem = $state<string | null>(null);
</script>

<Section.Root id="flights-navigation-menu">
	<div
		class={cn(
			'tablet:p-7.5 desktop:px-10 desktop:py-8.75 rounded-default bg-section-bg px-4 py-5',
			className
		)}
	>
		<h2
			id="title-flights-nav-block"
			class="desktop:pb-6.25 desktop:mb-6.25 desktop:border-b desktop:border-b-gray-border"
		>
			Навигация по авиаперелетам
		</h2>
		<div
			class="rounded-default desktop:flex-row desktop:gap-0 flex flex-col justify-between gap-2.5"
		>
			{#each menuData as menu}
				{@render menuListTransformer(menu.title, menu.items, menu.button)}
			{/each}
		</div>
	</div>
</Section.Root>

{#snippet menuListTransformer(
	title: string,
	items: { url: string; title: string }[],
	button: { label: string; url: string }
)}
	{@const isItemSelected = selectedMenuItem === title}
	{#snippet link(href: string, label: string, title: string)}
		<a
			class="text-accent-blue hover:text-active-blue font-normal"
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
			><span>{button.label}</span><IconArrowTopRight
				class="text-group-hover:text-white"
				color={null}
			/></BaseButton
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
