<script lang="ts">
	import * as Section from '$lib/components/Section';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import type { DirectRoute } from '$lib/types';
	import { cn } from '$lib/utils';

	interface Props {
		cities: DirectRoute[];
		title: string;
		subtitle?: string;
	}

	let { cities, title, subtitle }: Props = $props();
	let isLoadingCityCode = $state('');
	let visibleCount = $state<number>(15);
</script>

<Section.Root className="bg-section-bg rounded-default py-11.25 px-10.5 flex flex-col items-center">
	<Section.TitleGroup {title} {subtitle} />
	{#if cities.length === 0}
		<p class="mb-3 text-center text-gray-500">Данные о городах загружаются...</p>
	{:else}
		<div class="mb-5 grid w-full grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-5">
			<!-- limit visible quantity to 15 (5x3 grid) -->
			{#each cities.slice(0, visibleCount) as route (route.cityCode)}
				<a
					href={`/cities/${route.cityCode?.toLowerCase()}/flights`}
					class={cn(
						'transition-default flex flex-col items-start justify-between gap-0.5 rounded-default border border-gray-200 px-7.5 py-5 hover:border-accent-blue desktop:px-[23px] desktop:py-[17px]',
						isLoadingCityCode === route.cityCode && 'pointer-events-none animate-pulse opacity-70'
					)}
					onclick={() => (isLoadingCityCode = route.cityCode)}
				>
					<p
						class="text-left text-lg font-medium text-black tablet:text-xl desktop:text-lg dark:text-white"
					>
						{route.cityName || route.cityCode}
					</p>
					{#if route.minPrice === undefined}
						<p class="text-lg text-accent-blue desktop:text-base">
							{route?.airportCode}
						</p>
					{:else}
						<p class="text-lg text-accent-blue desktop:text-base">
							от {route?.minPrice?.toLocaleString('ru-RU')} ₽
						</p>
					{/if}
				</a>
			{/each}
		</div>
	{/if}
	{#if cities.length > visibleCount}
		<GhostButton className="self-center" onClick={() => (visibleCount += 10)}>
			Показать ещё ({cities.length - visibleCount})
		</GhostButton>
	{/if}
</Section.Root>
