<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Component } from 'svelte';

	let {
		Icon,
		title,
		subtitle,
		className
	}: { Icon: Component; title: string | number; subtitle: string; className?: string } = $props();
</script>

<div
	class={cn(
		'rounded-default desktop:h-[200px] tablet:flex-col gap-6.5 desktop:p-4 tablet:items-start group flex flex-row items-center justify-start border border-gray-100 px-7 py-5',
		className
	)}
>
	<span class="tablet:mb-8" aria-hidden="true"><Icon /></span>
	<div class="flex flex-col">
		<h6 class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{title}</h6>
		<small>{subtitle}</small>
	</div>
</div>
