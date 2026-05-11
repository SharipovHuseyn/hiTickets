<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { quintOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import { cn } from '$lib/utils';
	import IconArrowBottom from '../icons/IconArrowBottom.svelte';

	interface NavItem {
		url: Pathname;
		title: string;
	}

	interface NavSection {
		title: string;
		items: NavItem[];
		twoColumns?: boolean;
	}

	interface Props {
		sections: NavSection[];
		title?: string;
		className?: string;
	}

	let { sections, title = 'Навигация по Отелям', className }: Props = $props();

	let openSection = $state<string | null>(null);
</script>

<div
	class={cn(
		'rounded-default bg-section-bg px-4 py-5 tablet:p-7.5 desktop:px-10 desktop:py-8.75',
		className
	)}
>
	<h2 class="mb-5 desktop:mb-6.25 desktop:border-b desktop:border-b-gray-border desktop:pb-6.25">
		{title}
	</h2>

	<!-- Desktop: columns layout -->
	<div class="hidden desktop:flex desktop:justify-between desktop:gap-10">
		{#each sections as section (section.title)}
			<div class="flex flex-col">
				<h6 class="mb-5">{section.title}</h6>
				<nav>
					<ol
						class={cn(
							'space-y-4.5',
							section.twoColumns ? 'grid grid-cols-2 space-y-0 gap-x-8 gap-y-4.5' : ''
						)}
					>
						{#each section.items as item, index (`${section.title}-${item.title}-${item.url}-${index}`)}
							<li>
								<a
									href={resolve(item.url as any)}
									class="font-normal text-accent-blue hover:text-active-blue">{item.title}</a
								>
							</li>
						{/each}
					</ol>
				</nav>
			</div>
		{/each}
	</div>

	<!-- Mobile/Tablet: accordion -->
	<div class="flex flex-col gap-2.5 desktop:hidden">
		{#each sections as section (section.title)}
			{@const isOpen = openSection === section.title}
			<div class="flex flex-col overflow-hidden rounded-[13px] bg-accordion-bg">
				<button
					type="button"
					class="flex min-h-[65px] items-center justify-between px-5 py-3 text-left"
					onclick={() => (isOpen ? (openSection = null) : (openSection = section.title))}
				>
					<span class="p1-medium text-base-text-color">{section.title}</span>
					<span
						class="flex h-10 w-10 shrink-0 items-center justify-center text-accent-blue transition-transform duration-300 {isOpen
							? 'rotate-180'
							: ''}"
					>
						<IconArrowBottom fill="currentColor" />
					</span>
				</button>
				{#if isOpen}
					<nav class="px-5 pb-5" transition:slide={{ delay: 250, duration: 300, easing: quintOut }}>
						<ol>
							{#each section.items as item, i (`${section.title}-${item.title}-${item.url}-${i}`)}
								<li
									class={cn(
										'p2 py-[17px]',
										i < section.items.length - 1 ? 'border-b border-accent-blue/10' : ''
									)}
								>
									<a
										href={resolve(item.url as any)}
										class="font-normal text-accent-blue hover:text-active-blue">{item.title}</a
									>
								</li>
							{/each}
						</ol>
					</nav>
				{/if}
			</div>
		{/each}
	</div>
</div>
