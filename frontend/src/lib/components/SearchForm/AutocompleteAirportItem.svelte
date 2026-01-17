<script lang="ts">
	import IconAirplane from '$lib/assets/figma/icons/IconAirplane.svelte';
	import { cn } from '$lib/utils';

	interface AutocompleteAirportItemProps {
		name: string;
		iataCode: string;
		isSelected?: boolean;
		onclick?: () => void;
	}

	let {
		name,
		iataCode,
		isSelected = false,
		onclick
	}: AutocompleteAirportItemProps = $props();
</script>

<button
	type="button"
	{onclick}
	class={cn(
		'flex h-[53px] w-full cursor-pointer items-center border-b border-gray-100 px-5 transition-colors hover:bg-gray-50 last:border-b-0',
		isSelected && 'bg-gray-50'
	)}
>
	<!-- Icon and Title -->
	<div class="ml-[51px] flex items-center gap-[15px]">
		<IconAirplane class="size-[23px] shrink-0" />
		<p class="text-base font-normal leading-[22px] text-black">
			{name}
		</p>
	</div>

	<!-- IATA Code -->
	<p class="ml-auto text-base font-medium leading-[1.4] text-gray-500">
		{iataCode}
	</p>
</button>
