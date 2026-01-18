<script lang="ts">
	import { SearchForm } from '$lib';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
</svelte:boundary>
