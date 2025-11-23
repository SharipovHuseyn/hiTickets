<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';

	let { airportName, airportCity }: { airportName: string; airportCity: string } = $props();
</script>

<MicroCardRoot className="py-5 px-6.25">
	<h5 class="font-medium group-hover:text-accent-blue">{airportName}</h5>
	<span class="text-accent-blue text-[18px] font-normal">{airportCity}</span>
</MicroCardRoot>

<style>
</style>
