<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<div class="tablet:grid-cols-2 desktop:grid-cols-4 grid w-full grid-cols-1 gap-4">
	{@render children()}
</div>

<style>
</style>
