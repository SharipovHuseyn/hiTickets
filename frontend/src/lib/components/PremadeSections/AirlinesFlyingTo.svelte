<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Section from '$lib/components/Section';
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import type { Airline } from '$lib/server/cms/payload-types';

	interface Props {
		title: string;
		subtitle: string;
		airlines: Airline[];
	}

	let { title, subtitle, airlines }: Props = $props();

	let visibleCount = $state<number>(10);
</script>

<Section.Root className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center">
	<Section.TitleGroup {title} {subtitle} classContainer="mb-7.5" />
	<div class="mb-7.5 grid grid-cols-5 gap-4">
		{#each airlines as airline, index (airline.id)}
			{#if index < visibleCount}
				<AirlineItem href={`/airlines/${airline.slug}`} name={airline.name} code={airline.iataCode}
				></AirlineItem>
			{/if}
		{/each}
	</div>
	<GhostButton className="self-center" onClick={() => (visibleCount += 5)}>
		Все авиакомпании
	</GhostButton>
</Section.Root>
