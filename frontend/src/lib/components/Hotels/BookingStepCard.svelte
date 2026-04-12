<script lang="ts">
	import { resolve } from '$app/paths';
	import { slide } from 'svelte/transition';
	import IconArrowTopRight from '$lib/components/icons/IconArrowTopRight.svelte';
	import IconArrowBottom from '$lib/components/icons/IconArrowBottom.svelte';
	import type { Pathname } from '$app/types';

	interface StepLink {
		url: Pathname;
		title: string;
	}

	interface Props {
		id: number | string;
		title: string;
		description: string;
		link?: StepLink;
		/** 'mobile' — аккордеон, 'desktop' — карточка с hover-эффектом */
		variant: 'mobile' | 'desktop';
		open?: boolean;
		ontoggle?: () => void;
	}

	let { id, title, description, link, variant, open = false, ontoggle }: Props = $props();
</script>

{#if variant === 'mobile'}
	<div class="rounded-[13px] bg-section-bg px-[23px] py-4">
		<button class="flex w-full items-center gap-4" onclick={ontoggle} aria-expanded={open}>
			<span
				class="flex h-[38px] w-[43px] shrink-0 items-center justify-center rounded-[13px] border-2 border-accent-blue text-base font-semibold text-accent-blue transition-colors duration-200"
			>
				{id}
			</span>
			<p class="p1 flex-1 text-left font-semibold transition-colors" class:text-accent-blue={open}>
				{title}
			</p>
			<span
				class="shrink-0 text-accent-blue transition-transform duration-200"
				class:rotate-180={open}
			>
				<IconArrowBottom fill="currentColor" />
			</span>
		</button>
		{#if open}
			<div class="mt-3 flex flex-col gap-3" transition:slide={{ duration: 250 }}>
				<p class="p3 text-gray-600 dark:text-gray-400">{description}</p>
				{#if link}
					<a
						href={resolve(link.url as any)}
						class="p3 flex items-center gap-2.5 font-medium text-accent-blue"
					>
						{link.title}<IconArrowTopRight />
					</a>
				{/if}
			</div>
		{/if}
	</div>
{:else}
	<div
		class="group flex flex-col rounded-[13px] bg-section-bg p-[23px] transition-all duration-300 hover:-translate-y-2 hover:bg-accent-blue"
	>
		<span
			class="flex h-[38px] w-[43px] shrink-0 items-center justify-center rounded-[13px] border-2 border-accent-blue text-base font-semibold text-accent-blue transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-accent-blue"
		>
			{id}
		</span>
		<p
			class="mt-[31px] text-[25px] leading-[1.2] font-semibold text-base-text-color transition-colors duration-300 group-hover:text-white"
		>
			{title}
		</p>
		<p
			class="p3 mt-[15px] text-gray-600 transition-colors duration-300 group-hover:text-white dark:text-gray-400"
		>
			{description}
		</p>
		{#if link}
			<a
				href={resolve(link.url as any)}
				class="p3 mt-[23px] flex items-center gap-2.5 font-medium text-accent-blue transition-colors duration-300 group-hover:text-white"
				>{link.title}<IconArrowTopRight color="currentColor" /></a
			>
		{/if}
	</div>
{/if}
