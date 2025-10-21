<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';

	interface Props {
		title: string;
		description: string;
		SvgIcon: any;
		link: { url: string | null; title: string | null };
		className?: string;
	}

	let { title, description, link, SvgIcon, className }: Props = $props();
</script>

<div
	class={cn(
		'tablet:px-[30px] tablet:py-[25px] tablet:h-[198px] desktop:h-[220px] rounded-default bg-section-bg transition-default group group relative h-[179px] overflow-hidden px-[20px] py-[15px]',
		className
	)}
>
	<h5 class="group-hover:text-accent-blue mb-3.5 transition-colors">{title}</h5>
	<p class="p3 mb-[19px] text-gray-600 dark:text-white">{description}</p>
	{#if link.url}
		<a href={link.url} class="mt-5 flex items-center gap-2.5">{link.title}<IconArrowTopRight /></a>
	{/if}
	{#if SvgIcon}
		<SvgIcon
			class="transition-default absolute bottom-0 right-0 group-hover:bottom-1 group-hover:right-1 group-hover:scale-110"
		/>
	{/if}
</div>

<style>
</style>
