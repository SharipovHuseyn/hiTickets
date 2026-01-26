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
		'group flex flex-row items-center justify-start gap-6.5 rounded-default border border-gray-100 px-7 py-5 tablet:flex-col tablet:items-start desktop:h-[200px] desktop:p-4',
		className
	)}
>
	<span class="tablet:mb-8" aria-hidden="true"><Icon /></span>
	<div class="flex flex-col">
		<h6 class="mb-1 text-31 font-semibold group-hover:text-accent-blue">{title}</h6>
		<small>{subtitle}</small>
	</div>
</div>
