<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { cn } from '$lib/utils';
	import type { Component } from 'svelte';

	interface Props {
		title: string;
		description: string;
		SvgIcon: Component<{ class?: string }>;
		link?: { href: Pathname; title: string | null } | null;
		className?: string;
	}

	let { title, description, SvgIcon, link, className = '' }: Props = $props();
</script>

<div
	class={cn(
		'flex flex-col gap-3 rounded-default bg-section-bg px-5 py-[25px] tablet:px-[30px] tablet:py-[30px]',
		className
	)}
>
	<div class="flex size-[46px] shrink-0 items-center justify-center rounded-full bg-accent-blue">
		<SvgIcon />
	</div>
	<h5>{title}</h5>
	<p class="p3 text-gray-600 dark:text-gray-400">{description}</p>
	{#if link?.href}
		<a
			href={resolve(link.href as any)}
			class="mt-auto text-sm font-medium text-accent-blue hover:text-hover-blue"
		>
			{link.title}
		</a>
	{/if}
</div>
