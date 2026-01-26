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

	let { airlines = airlinesData, onShowAll = () => {} }: Props = $props();
</script>

<section
	class="transition-default w-full overflow-hidden rounded-default bg-section-bg py-5 tablet:p-7.5 desktop:min-h-[406px] desktop:p-8.75"
>
	<div
		class="grid-row-[auto_1fr] grid place-items-center gap-2.5 desktop:grid-cols-[auto_1fr] desktop:gap-24"
	>
		<!-- Header Section -->
		<div class="w-full self-start px-5.25 text-left tablet:px-0 desktop:max-w-96">
			<h2 class="mb-3.25 text-[22px] leading-[1.2] font-medium tablet:mb-2.5 desktop:mb-5">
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
		<div class="flex w-full items-center justify-center px-5.25 tablet:px-0 desktop:hidden">
			<BaseButton className="w-full" type="link" href="/airlines">Все авиакомпании</BaseButton>
		</div>
	</div>
</section>
