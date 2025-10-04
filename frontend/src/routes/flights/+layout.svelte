<script lang="ts">
	let { children } = $props();
</script>

<div class="mx-auto">
	{@render children?.()}
</div>
