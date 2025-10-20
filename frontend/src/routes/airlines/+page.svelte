<script lang="ts">
	import Airlines from '$lib/components/Airlines.svelte';
</script>

<div class="container mx-auto p-5">
	<Airlines
		onShowAll={() => {
			console.log('Show all airlines clicked');
			// Можно добавить навигацию к полному списку авиакомпаний
		}}
	/>
</div>
