<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Section from '$lib/components/Section';
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import type { Airline } from '$lib/server/cms/payload-types';

	interface Props {
		title: string;
		subtitle?: string;
		airlines: Airline[];
		sectionId?: string;
	}

	let { title, subtitle, airlines, sectionId = 'airlines' }: Props = $props();

	let visibleCount = $state<number>(10);
</script>

<Section.Root
	className="bg-white rounded-default px-11.25 py-10 flex flex-col items-center"
	id={sectionId}
>
	<Section.TitleGroup {title} {subtitle} />
	{#if airlines.length === 0}
		<p class="mb-3 text-center text-gray-500">Данные загружаются...</p>
	{:else}
		<div class="mb-7.5 grid grid-cols-5 gap-4">
			{#each airlines.slice(0, visibleCount) as airline (airline.id)}
				<AirlineItem
					href={`/airlines/${airline.iataCode}/flights`}
					name={airline.name || airline.iataCode}
					code={airline.iataCode}
				/>
			{/each}
		</div>
		{#if airlines.length > visibleCount}
			<GhostButton className="self-center" onClick={() => (visibleCount += 10)}>
				Показать ещё ({airlines.length - visibleCount})
			</GhostButton>
		{/if}
	{/if}
	<GhostButton className="self-center" onClick={() => (visibleCount += 5)}>
		Все авиакомпании
	</GhostButton>
</Section.Root>

<!-- <div class="mb-7.5 grid grid-cols-5 gap-4">
	{#each airlines as airline, index (airline.id)}
		{#if index < visibleCount}
			<AirlineItem href={`/airlines/${airline.slug}`} name={airline.name} code={airline.iataCode}
			></AirlineItem>
		{/if}
	{/each}
</div> -->
