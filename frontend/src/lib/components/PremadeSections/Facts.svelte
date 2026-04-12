<script lang="ts">
	import type { Component } from 'svelte';
	import StatGridItem from '../StatsGrid/StatGridItem.svelte';
	import * as Section from '$lib/components/Section';
	import { cn } from '$lib/utils';

	interface Props {
		title: string;
		subtitle?: string;
		items: { Icon: Component; title: string; subtitle: string }[];
		sectionId?: string;
	}

	let { title, subtitle, items, sectionId = 'facts' }: Props = $props();
</script>

<Section.Root id={sectionId} className="bg-section-bg rounded-default py-11.25 px-10.5 ">
	<Section.TitleGroup {title} {subtitle} />

	<div
		class={cn(
			'grid grid-cols-1 gap-8 tablet:grid-cols-2 desktop:grid desktop:grid-cols-4',
			items.length < 4 && 'desktop:grid-cols-3'
		)}
	>
		{#each items as item (item.title)}
			<StatGridItem
				Icon={item.Icon}
				title={item.title}
				subtitle={item.subtitle}
				className="flex-1"
			/>
		{/each}
	</div>
</Section.Root>
