<script lang="ts">
	import AirlineItem from '$lib/components/AirlineItem.svelte';
	import BaseButton from './BaseButton.svelte';
	import { airlinesData } from '$lib/placeholder.data';

	interface Airline {
		id: string;
		name: string;
		code: string;
		logo: string;
	}

	interface Props {
		airlines?: Airline[];
		onShowAll?: () => void;
	}

	let {
		airlines = airlinesData,
		onShowAll = () => {}
	}: Props = $props();
</script>

<section
	class="rounded-default tablet:p-7.5 desktop:p-8.75 desktop:min-h-[406px] w-full overflow-hidden bg-section-bg transition-default py-5"
>
	<div
		class="desktop:grid-cols-[auto_1fr] grid-row-[auto_1fr] desktop:gap-24 grid place-items-center gap-2.5"
	>
		<!-- Header Section -->
		<div class="desktop:max-w-96 tablet:px-0 px-5.25 w-full self-start text-left">
			<h2 class="desktop:mb-5 tablet:mb-2.5 mb-3.25 text-[22px] font-medium leading-[1.2]">
				Авиакомпании
			</h2>
			<p
				class="tablet:text-base tablet:leading-[22px] tablet:mb-7.5 text-left text-sm font-normal leading-[1.4]"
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
					code={airline.code}
					logo={airline.logo}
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
