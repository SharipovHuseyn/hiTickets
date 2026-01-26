<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';

	let {
		airportName,
		airportCity,
		href
	}: { airportName: string; airportCity: string; href: string } = $props();
</script>

<MicroCardRoot {href} className="py-5 px-6.25 text-left space-y-2">
	<h5 class="font-medium group-hover:text-accent-blue">{airportName}</h5>
	<span class="text-[18px] font-normal text-accent-blue">{airportCity}</span>
</MicroCardRoot>

<style>
</style>
