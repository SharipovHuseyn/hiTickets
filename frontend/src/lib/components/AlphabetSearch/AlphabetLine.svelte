<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div
	class="flex items-start justify-start gap-3.25 desktop:items-center desktop:justify-center desktop:gap-1.75"
>
	{@render children()}
</div>

<style>
</style>
