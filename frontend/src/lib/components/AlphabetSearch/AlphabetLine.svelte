<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="gap-3.25 desktop:gap-1.75 desktop:items-center flex items-start justify-start desktop:justify-center">
	{@render children()}
</div>

<style>
</style>
