<script lang="ts">
	import type { EnrichedEntity } from '$lib/api/flights';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import * as Section from '$lib/components/Section';
	import { activeCurrency } from '$lib/share.svelte';
	import { cn, currencyData } from '$lib/utils';
	import { resolve } from '$app/paths';

	interface Props {
		countries: EnrichedEntity[];
		title: string;
		subtitle?: string;
		sectionId?: string;
	}

	let { countries, title, subtitle, sectionId = 'countries' }: Props = $props();
	let isLoadingCityCode = $state('');
	let visibleCount = $state<number>(15);
</script>

<Section.Root
	id={sectionId}
	className="bg-section-bg rounded-default p-5 tablet:p-7.5 desktop:py-11.25 desktop:px-10.5 flex flex-col items-center"
>
	<Section.TitleGroup {title} {subtitle} />
	{#if !countries || countries.length === 0}
		<p class="mb-3 text-center text-gray-500">Ничего не удалось найти.</p>
	{:else}
		<div class="mb-5 grid w-full grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-5">
			<!-- limit visible quantity to 15 (5x3 grid) -->
			{#each countries.slice(0, visibleCount) as route (route.iataCode)}
				<a
					href={resolve(`/countries/${route.iataCode?.toLowerCase()}/flights` as any)}
					class={cn(
						'transition-default flex flex-col items-start justify-between gap-0.5 rounded-default border border-gray-200 px-7.5 py-5 hover:border-accent-blue desktop:px-[23px] desktop:py-[17px]',
						isLoadingCityCode === route.iataCode && 'pointer-events-none animate-pulse opacity-70'
					)}
					onclick={() => (isLoadingCityCode = route.iataCode)}
				>
					<p
						class="text-left text-lg font-medium text-black tablet:text-xl desktop:text-lg dark:text-white"
					>
						{route.name || route.iataCode}
					</p>
					{#if route.minPrice === undefined}
						<p class="text-lg text-accent-blue desktop:text-base">
							{route?.iataCode}
						</p>
					{:else}
						<span class="text-lg text-accent-blue desktop:text-base"
							>от {route?.minPrice?.toLocaleString('ru-RU') || 0}
							{currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}</span
						>
					{/if}
				</a>
			{/each}
		</div>
	{/if}
	{#if countries.length > visibleCount}
		<GhostButton className="self-center" onClick={() => (visibleCount += 10)}>
			Показать ещё ({countries.length - visibleCount})
		</GhostButton>
	{/if}
</Section.Root>
