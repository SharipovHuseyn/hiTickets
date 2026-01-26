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
		'flex h-[65px] w-full items-center justify-between rounded-sm border-2 border-transparent bg-white px-5 py-4 transition-all hover:bg-gray-100 focus:border-accent-blue focus:outline-none active:bg-gray-200',
		className
	)}
>
	<div class="flex grow items-center justify-between gap-[7px]">
		<div class="flex flex-col items-start gap-px">
			<p class="text-base leading-[22px] font-normal whitespace-nowrap text-black">
				{passengerText}
			</p>
			<p class="text-sm leading-[22px] font-normal whitespace-nowrap text-gray-400">
				{cabinClass}
			</p>
		</div>
		<div class="flex rotate-90 items-center justify-center">
			<IconChevronRight
				class={cn(
					'size-6 rotate-270 text-accent-blue transition-transform tablet:rotate-0',
					visible && 'tablet:rotate-180'
				)}
				aria-hidden="true"
			/>
		</div>
	</div>
</button>
