<script lang="ts">
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import * as Section from '$lib/components/Section';
	import type { AirlineInfo } from '$lib/types';

	interface Props {
		title: string;
		subtitle?: string;
		airlines: AirlineInfo[];
		sectionId?: string;
	}

	let { title, subtitle, airlines, sectionId = 'airlines' }: Props = $props();

	let visibleCount = $state<number>(10);
</script>

<Section.Root
	className="bg-white rounded-default py-5 tablet:p-7.5 desktop:px-11.25 desktop:py-10 flex flex-col items-center"
	id={sectionId}
>
	<Section.TitleGroup className="px-5 tablet:px-0" {title} {subtitle} />
	{#if airlines.length === 0}
		<p class="mb-3 text-center text-gray-500">Данные загружаются...</p>
	{:else}
		<div class="mb-7.5 grid w-full grid-cols-1 tablet:grid-cols-3 tablet:gap-2 desktop:grid-cols-5">
			{#each airlines.slice(0, visibleCount) as airline}
				<AirlineItem
					href={`/airlines/${airline?.iataCode?.toLowerCase() || airline?.code?.toLowerCase()}/flights`}
					name={airline.name || airline.iataCode}
					code={airline.iataCode || airline.code}
					className="border-none"
				/>
			{/each}
		</div>
		{#if airlines.length > visibleCount}
			<GhostButton className="self-center" onClick={() => (visibleCount += 10)}>
				Показать ещё ({airlines.length - visibleCount})
			</GhostButton>
		{/if}
	{/if}
</Section.Root>
