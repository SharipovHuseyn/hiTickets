<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Section from '$lib/components/Section';
	import MicroCardRoot from '$lib/components/MicroCards/MicroCardRoot.svelte';
	import type { Airport } from '$lib/server/cms/payload-types';

	interface Props {
		title: string;
		subtitle?: string;
		airports: Airport[];
		sectionId?: string;
	}

	let { title, subtitle, airports, sectionId = 'airports' }: Props = $props();
</script>

<Section.Root
	id={sectionId}
	className="bg-section-bg rounded-default py-11.25 px-10.5 flex flex-col"
>
	<Section.TitleGroup {title} {subtitle} />
	<div class="tablet:grid-cols-2 desktop:grid-cols-5 grid grid-cols-1 gap-2">
		{#each airports as airport}
			<MicroCardRoot
				href={`/airports/${airport.slug}/flights`}
				className="py-4.25 px-5.75 text-left space-y-2 border border-[#898F9A]/20 rounded-default text-black dark:text-white"
			>
				<h5 class="group-hover:text-accent-blue font-medium">{airport.name}</h5>
				<span class="text-accent-blue text-[18px] font-normal">{airport.iataCode}</span>
			</MicroCardRoot>
		{/each}
	</div>
</Section.Root>
