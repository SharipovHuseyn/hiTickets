<script lang="ts">
	import MicroCardRoot from '$lib/components/MicroCards/MicroCardRoot.svelte';
	import * as Section from '$lib/components/Section';
	import type { Airport } from '$lib/server/cms/payload-types';
	import { activeCurrency } from '$lib/share.svelte';
	import { currencyData } from '$lib/utils';

	interface Props {
		title: string;
		subtitle?: string;
		airports: (Airport & { minPrice: number })[]; // Расширяем тип Airport, добавляя поле minPrice
		sectionId?: string;
	}

	let { title, subtitle, airports, sectionId = 'airports' }: Props = $props();
</script>

<Section.Root
	id={sectionId}
	className="bg-section-bg rounded-default py-11.25 px-10.5 flex flex-col"
>
	<Section.TitleGroup {title} {subtitle} />
	<div class="grid grid-cols-1 gap-2 tablet:grid-cols-2 desktop:grid-cols-5">
		{#each airports as airport}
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
</Section.Root>
