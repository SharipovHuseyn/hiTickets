<script lang="ts">
	import IconLocationPin from '$lib/assets/figma/icons/IconLocationPin.svelte';
	import { highlightText, type TextPart } from '$lib/utils/highlightText';
	import { cn } from '$lib/utils';

	interface Props {
		name: string;
		country: string;
		iataCode: string;
		query: string;
		isSelected?: boolean;
		onclick?: () => void;
	}

	let { name, country, iataCode, query, isSelected = false, onclick }: Props = $props();

	const nameParts = $derived(highlightText(name, query));
</script>

<button
	type="button"
	{onclick}
	class={cn(
		'flex w-full cursor-pointer items-center justify-between border-b border-gray-100 px-5 py-[17px] transition-colors last:border-b-0 hover:bg-gray-50',
		isSelected && 'bg-gray-50'
	)}
>
	<!-- Pin Icon with Title -->
	<div class="flex items-center gap-[13px]">
		<IconLocationPin />
		<div class="flex flex-col items-start">
			<!-- City Name with Highlighting -->
			<p class="text-[18px] leading-none text-black">
				{#each nameParts as part}
					{#if part.highlighted}
						<span class="font-bold">{part.text}</span>
					{:else}
						<span class="font-normal">{part.text}</span>
					{/if}
				{/each}
			</p>
			<!-- Country Name -->
			<p class="text-sm leading-[22px] font-normal text-accent-blue">
				{country}
			</p>
		</div>
	</div>

	<!-- IATA Code -->
	<p class="text-base leading-[1.4] font-medium text-gray-500">
		{iataCode}
	</p>
</button>
