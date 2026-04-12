<script lang="ts">
	import type { EnrichedEntity } from '$lib/api/flights';
	import MicroCardRoot from '$lib/components/MicroCards/MicroCardRoot.svelte';
	import * as Section from '$lib/components/Section';
	import { activeCurrency } from '$lib/share.svelte';
	import { currencyData } from '$lib/utils';
	import GhostButton from '../GhostButton.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		airports: EnrichedEntity[];
		sectionId?: string;
	}

	let { title, subtitle, airports, sectionId = 'airports' }: Props = $props();
	let visibleCount = $state(15);
</script>

<Section.Root
	id={sectionId}
	className="bg-section-bg rounded-default p-5 tablet:p-7.5 desktop:py-11.25 desktop:px-10.5 flex flex-col"
>
	<Section.TitleGroup {title} {subtitle} />
	{#if !airports || airports.length === 0}
		<p class="mb-3 text-center text-gray-500">Ничего не удалось найти.</p>
	{:else}
		<div class="mb-7.5 grid grid-cols-1 gap-2 tablet:grid-cols-2 desktop:grid-cols-5">
			{#each airports.slice(0, visibleCount) as airport (airport.slug)}
				<MicroCardRoot
					href={`/airports/${airport?.slug?.toLowerCase()}/flights`}
					className="py-4.25 px-5.75 text-left space-y-2 border border-[#898F9A]/20 rounded-default text-black dark:text-white"
				>
					<h5 class="font-medium group-hover:text-accent-blue">{airport.name}</h5>
					<span class="text-[18px] font-normal text-accent-blue"
						>от {airport?.minPrice?.toLocaleString('ru-RU') || 0}
						{currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}</span
					>
				</MicroCardRoot>
			{/each}
		</div>
		{#if airports.length > visibleCount}
			<GhostButton className="self-center" onClick={() => (visibleCount += 10)}>
				Показать ещё ({airports.length - visibleCount})
			</GhostButton>
		{/if}
	{/if}
</Section.Root>
