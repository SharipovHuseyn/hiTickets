<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';

	let { city, country, href }: { city: string; country: string; href: string } = $props();
</script>

<MicroCardRoot {href} className="py-5 px-6.25 text-left ">
	<h5 class="font-medium text-black dark:text-white">{city}</h5>
	<span class="text-[18px] font-normal text-accent-blue">{country}</span>
</MicroCardRoot>

<style>
</style>
