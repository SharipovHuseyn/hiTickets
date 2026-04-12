<script lang="ts">
	import * as Section from '$lib/components/Section';
	import type { AggregatedFlight } from '$lib/server/cms/city-page-types';
	import { cn } from '$lib/utils';
	import { IconChevronDown } from '../icons';
	import TicketPreviewCompactWeek from '../TicketPreviewCompactWeek.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		sectionId?: string;
		flights: AggregatedFlight[];
	}
	let { title, subtitle, sectionId, flights }: Props = $props();

	const DEFAUL_VISIBLE_COUNT = 6;
	let visibleCount = $state<number>(DEFAUL_VISIBLE_COUNT);
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	{#if flights}
		<div class="grid grid-cols-1 rounded-default bg-white">
			{#each flights.slice(0, visibleCount) as flight (flight.origin.iataCode + flight.destination.iataCode)}
				<TicketPreviewCompactWeek {flight}></TicketPreviewCompactWeek>
			{/each}
		</div>

		{#if flights.length > DEFAUL_VISIBLE_COUNT}
			<button
				onclick={() => {
					if (visibleCount >= flights.length) {
						visibleCount = DEFAUL_VISIBLE_COUNT;
					} else {
						visibleCount += DEFAUL_VISIBLE_COUNT;
					}
				}}
				class={cn(
					'mt-2.5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-default',
					'transition-default border border-gray-200 font-medium',
					'bg-white hover:bg-selected-blue hover:text-accent-blue'
				)}
			>
				<span>{visibleCount >= flights.length ? 'Свернуть' : 'Показать ещё'}</span><IconChevronDown
					class={cn('text-accent-blue', visibleCount >= flights.length && 'rotate-180')}
				/>
			</button>
		{/if}
	{:else}
		<p class="text-center text-gray-500">Нет доступных рейсов</p>
	{/if}
</Section.Root>
