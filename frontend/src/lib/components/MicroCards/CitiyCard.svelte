<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';

	let { city, country, href }: { city: string; country: string; href: string } = $props();
</script>

<MicroCardRoot {href} className="py-5 px-6.25">
	<h5 class="font-medium group-hover:text-accent-blue">{city}</h5>
	<span class="text-accent-blue text-[18px] font-normal">{country}</span>
</MicroCardRoot>

<style>
</style>
