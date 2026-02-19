<script lang="ts">
	import BoundaryError from '$lib/components/BoundaryError.svelte';
</script>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
</svelte:boundary>
