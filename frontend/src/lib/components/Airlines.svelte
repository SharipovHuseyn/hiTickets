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

<section
	class="transition-default rounded-default bg-section-bg tablet:p-7.5 desktop:min-h-[406px] desktop:p-8.75 w-full overflow-hidden py-5"
>
	<div
		class="grid-row-[auto_1fr] desktop:grid-cols-[auto_1fr] desktop:gap-24 grid place-items-center gap-2.5"
	>
		<!-- Header Section -->
		<div class="px-5.25 tablet:px-0 desktop:max-w-96 w-full self-start text-left">
			<h2 class="mb-3.25 tablet:mb-2.5 desktop:mb-5 text-22 font-medium leading-[1.2]">
				Авиакомпании
			</h2>
			<p
				class="tablet:mb-7.5 tablet:text-base tablet:leading-[22px] text-left text-sm font-normal leading-[1.4]"
			>
				Только авиакомпании, которые гарантируют безопасность и качественный сервис на борту
			</p>
			<div class="desktop:flex hidden">
				<BaseButton className="w-full" type="link" href="/airlines">Все авиакомпании</BaseButton>
			</div>
		</div>

		<!-- Tablet & Desktop: Column 1 (items 0-3) -->
		<div class="tablet:grid-cols-3 grid w-full grid-cols-1 gap-2">
			{#each airlines as airline}
				<AirlineItem
					href="/"
					name={airline.name}
					code={airline.iataCode}
					logo={airline.iataCode}
					className="w-full"
				/>
			{/each}
		</div>

		<!-- Show All Button -->
		<div class="px-5.25 tablet:px-0 desktop:hidden flex w-full items-center justify-center">
			<BaseButton className="w-full" type="link" href="/airlines">Все авиакомпании</BaseButton>
		</div>
	</div>
</section>
