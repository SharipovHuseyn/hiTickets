<script lang="ts">
	import type { Component } from 'svelte';

	let { Icon, title, subtitle }: { Icon: Component; title: string | number; subtitle: string } =
		$props();
</script>

<div
	class="rounded-default desktop:h-[200px] tablet:flex-col gap-6.5 desktop:p-4 group flex flex-row items-center tablet:items-start justify-start border border-gray-100 px-7 py-5"
>
	<span class="tablet:mb-8" aria-hidden="true"><Icon /></span>
	<div class="flex flex-col">
		<h6 class="group-hover:text-accent-blue text-31 mb-1 font-semibold">{title}</h6>
		<small>{subtitle}</small>
	</div>
</div>
