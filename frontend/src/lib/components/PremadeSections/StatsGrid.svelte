<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import StatGridItem from '../StatsGrid/StatGridItem.svelte';
	import * as Section from '$lib/components/Section';

	interface Props {
		title: string;
		subtitle?: string;
		items: { Icon: Component; title: string; subtitle: string }[];
	}

	let { title, subtitle, items }: Props = $props();
</script>

<Section.Root className="bg-white rounded-default px-11.25 py-10">
	<Section.TitleGroup {title} {subtitle} classTitle="mb-5" />

	<div class="desktop:grid desktop:grid-cols-4 grid grid-cols-1 tablet:grid-cols-2 gap-8">
		{#each items as item, i}
			<StatGridItem Icon={item.Icon} title={item.title} subtitle={item.subtitle} />
		{/each}
	</div>
</Section.Root>
