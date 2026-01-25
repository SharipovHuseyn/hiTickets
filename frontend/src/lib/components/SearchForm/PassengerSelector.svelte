<script lang="ts">
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		passengers: number;
		cabinClass: string;
		onOpen?: () => void;
		className?: string;
		visible?: boolean;
	}

	let {
		passengers = $bindable(),
		cabinClass = $bindable(),
		onOpen,
		className = '',
		visible = false
	}: Props = $props();

	function handleClick() {
		onOpen?.();
	}

	const passengerText = $derived(`${passengers} пассажир${passengers > 1 ? 'а' : ''}`);
</script>

<button
	onclick={handleClick}
	class={cn(
		'focus:border-accent-blue flex h-[65px] w-full items-center justify-between rounded-sm border-2 border-transparent bg-white px-5 py-4 transition-all hover:bg-gray-100 focus:outline-none active:bg-gray-200',
		className
	)}
>
	<div class="flex grow items-center justify-between gap-[7px]">
		<div class="flex flex-col items-start gap-px">
			<p class="whitespace-nowrap text-base font-normal leading-[22px] text-black">
				{passengerText}
			</p>
			<p class="whitespace-nowrap text-sm font-normal leading-[22px] text-gray-400">
				{cabinClass}
			</p>
		</div>
		<div class="flex rotate-90 items-center justify-center">
			<IconChevronRight
				class={cn(
					'text-accent-blue rotate-270 tablet:rotate-0 size-6 transition-transform',
					visible && 'tablet:rotate-180'
				)}
				aria-hidden="true"
			/>
		</div>
	</div>
</button>
