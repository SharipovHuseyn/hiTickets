<script lang="ts">
	import { activeCurrency } from '$lib/share.svelte';
	import { cn, currencyData } from '$lib/utils';

	interface Props {
		dayNumber: number;
		tag?: 'cheapest' | 'fastest' | 'expensive' | undefined;
		price?: number | undefined;
		skeleton?: boolean;
	}

	let { tag, dayNumber, price, skeleton = false }: Props = $props();
</script>

<div
	class={cn(
		'h-[68px] w-[75px] rounded-2xl bg-white/50 px-[15px] py-2.5 text-black tablet:w-32',
		tag === 'cheapest' && 'bg-(--ticket-cheap) text-white',
		tag === 'fastest' && 'bg-(--ticket-fastest) text-white',
		tag === 'expensive' && 'bg-(--ticket-expensive) text-white',
		skeleton && '*:invisible'
	)}
>
	{#if dayNumber}
		<div class="text-base font-medium">
			{dayNumber}
		</div>
		{#if price}
			<div class="mt-1.5 text-[15px] font-medium" id="day-price">
				от {price.toLocaleString('ru-RU')}
				{currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}
			</div>
		{/if}
	{/if}
</div>
