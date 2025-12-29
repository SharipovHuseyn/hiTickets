<script lang="ts">
	import type { Component } from 'svelte';

	let { Icon, title, subtitle }: { Icon: Component; title: string | number; subtitle: string } = $props();
</script>

<div class="rounded-default desktop:h-[200px] group flex flex-col border border-gray-100 p-4">
	<span class="mb-8" aria-hidden="true"><Icon /></span>
	<h6 class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{title}</h6>
	<small>{subtitle}</small>
</div>
