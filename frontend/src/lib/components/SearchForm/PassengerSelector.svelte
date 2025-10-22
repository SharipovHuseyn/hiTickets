<script lang="ts">
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';

	interface PassengerSelectorProps {
		passengers: number;
		cabinClass: string;
		class?: string;
	}

	let { passengers = $bindable(), cabinClass = $bindable(), class: className = '' }: PassengerSelectorProps = $props();

	function openPassengerModal() {
		// TODO: Open modal to select passengers and cabin class
		console.log('Open passenger selector modal');
	}

	const passengerText = $derived(`${passengers} пассажир${passengers > 1 ? 'а' : ''}`);
</script>

<button
	type="button"
	onclick={openPassengerModal}
	class="bg-white h-[65px] rounded-small flex items-center justify-between px-5 py-4 hover:bg-gray-100 active:bg-gray-200 transition-all {className}"
>
	<div class="flex gap-[7px] items-center">
		<div class="flex flex-col gap-px items-start">
			<p class="text-base font-normal text-black leading-[22px] whitespace-nowrap">
				{passengerText}
			</p>
			<p class="text-sm font-normal text-gray-400 leading-[22px] whitespace-nowrap">
				{cabinClass}
			</p>
		</div>
		<div class="rotate-90">
			<IconChevronRight class="size-6 text-gray-500" aria-hidden="true" />
		</div>
	</div>
</button>
