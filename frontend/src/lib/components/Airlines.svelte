<script lang="ts">
	import type { NavigationMenuItem } from '$lib/api/flights';
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import BaseButton from './BaseButton.svelte';

	interface Airline {
		id: string;
		name: string;
		code: string;
		logo: string;
	}

	interface Props {
		airlines?: NavigationMenuItem[];
		onShowAll?: () => void;
	}

	let { airlines, onShowAll = () => {} }: Props = $props();
</script>

<div
	class="grid-row-[auto_1fr] grid place-items-center gap-2.5 desktop:grid-cols-[auto_1fr] desktop:gap-24"
>
	<!-- Header Section -->
	<div class="w-full self-start px-5.25 text-left tablet:px-0 desktop:max-w-96">
		<h2 class="mb-3.25 text-22 leading-[1.2] font-medium tablet:mb-2.5 desktop:mb-5">
			Авиакомпании
		</h2>
		<p
			class="text-left text-sm leading-[1.4] font-normal tablet:mb-7.5 tablet:text-base tablet:leading-[22px]"
		>
			Только авиакомпании, которые гарантируют безопасность и качественный сервис на борту
		</p>
		<div class="hidden desktop:flex">
			<BaseButton className="w-full" type="link" href="/airlines">Все авиакомпании</BaseButton>
		</div>
	</div>

	<!-- Tablet & Desktop: Column 1 (items 0-3) -->
	<div class="grid w-full grid-cols-1 gap-2 tablet:grid-cols-3">
		{#each airlines as airline}
			<AirlineItem href="/" name={airline.name} iataCode={airline.iataCode} className="w-full" />
		{/each}
	</div>

	<!-- Show All Button -->
	<div class="flex w-full items-center justify-center px-5.25 tablet:px-0 desktop:hidden">
		<BaseButton className="w-full" type="link" href="/airlines">Все авиакомпании</BaseButton>
	</div>
</div>
