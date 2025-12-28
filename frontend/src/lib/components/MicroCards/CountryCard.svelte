<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';

	let { countryName, href }: { countryName: string; href: string } = $props();
</script>

<MicroCardRoot {href} className="py-6.75 px-6.25 tablet:py-5 tablet:px-7.5">
	<h5 class="font-medium group-hover:text-accent-blue">{countryName}</h5>
</MicroCardRoot>

<style>
</style>
