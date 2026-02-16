<script lang="ts">
	import * as Section from '$lib/components/Section';
	import TicketPreviewItem from '$lib/components/TicketPreviewItem.svelte';
	import type { EnrichedFlightTicket, NormalizedDirection } from '$lib/server/cms/flights-types';
	import { IconChevronDown } from '../icons';

	interface Props {
		title: string;
		subtitle?: string;
		tickets: NormalizedDirection[];
		sectionId?: string;
	}
	let { title, subtitle, tickets, sectionId = 'direct-flights' }: Props = $props();

	let visibleCount = $state<number>(10);
</script>

<Section.Root
	id={sectionId}
	className="bg-white rounded-default px-4 py-5 tablet:p-7.5 desktop:px-11.25 desktop:py-10 flex flex-col items-center"
>
	<Section.TitleGroup {title} {subtitle} className="mb-7.5" />
	{#if tickets.length === 0}
		<p class="mb-3 text-center text-gray-500">Прямые рейсы не найдены</p>
	{:else}
		<div class="mb-7.5 grid w-full grid-cols-1 gap-4">
			{#each tickets.slice(0, visibleCount) as flight (flight.id)}
				<TicketPreviewItem
					bordered
					ticket={{
						id: flight.id,
						origin: flight.origin,
						destination: flight.destination,
						departDate: flight.departDate,
						returnDate: flight.returnDate,
						arrivalDate: flight.arrivalDate,
						price: flight.price,
						currency: flight.currency,
						tripClass: 0,
						airline: flight.airline,
						transfers: flight.transfers,
						duration: flight.duration,
						actual: true,
						foundAt: flight.fetchedAt,
						fetchedAt: flight.fetchedAt,
						bookingUrl: flight.bookingUrl,
						badges: flight.badges
					} satisfies EnrichedFlightTicket}
				/>
			{/each}
		</div>
		{#if tickets.length > visibleCount}
			<button
				onclick={() => (visibleCount += 10)}
				class="transition-default inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-default border border-gray-200 bg-white font-medium hover:bg-selected-blue hover:text-accent-blue"
			>
				<span>Показать ещё</span><IconChevronDown />
			</button>
		{/if}
	{/if}
</Section.Root>
