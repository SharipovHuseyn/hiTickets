<script lang="ts">
	import * as Section from '$lib/components/Section';
	import type { AggregatedFlight } from '$lib/server/cms/city-page-types';
	import { IconChevronDown } from '../icons';
	import TicketPreviewCompactWeek from '../TicketPreviewCompactWeek.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		sectionId?: string;
		flights: AggregatedFlight[];
	}
	let { title, subtitle, sectionId, flights }: Props = $props();

	let visibleCount = $state<number>(6);
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	{#if flights}
		<div class="grid grid-cols-1 rounded-default bg-white">
			{#each flights.slice(0, visibleCount) as flight}
				<TicketPreviewCompactWeek {flight}></TicketPreviewCompactWeek>
			{/each}
		</div>
		{#if flights.length > visibleCount}
			<button
				onclick={() => (visibleCount += 10)}
				class="transition-default mt-2.5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-default border border-gray-200 bg-white font-medium hover:bg-selected-blue hover:text-accent-blue"
			>
				<span>Показать ещё</span><IconChevronDown />
			</button>
		{/if}
	{:else}
		<p class="text-center text-gray-500">Нет доступных рейсов</p>
	{/if}
</Section.Root>
