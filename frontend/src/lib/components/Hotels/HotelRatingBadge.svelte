<script lang="ts">
	import { cn } from '$lib/utils';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';

	interface Props {
		rating: number;
		ratingLabel: string;
		reviews?: string;
		className?: string;
	}

	let { rating, ratingLabel, reviews = '', className = '' }: Props = $props();

	const isGood = $derived(rating >= 8);
</script>

<div class={cn('rounded-[9px] bg-section-bg p-1 shadow-sm', className)}>
	<div class="flex items-center gap-1.5 pr-1.5">
		<!-- Цветной бейдж со счётом -->
		<div
			class="flex items-center gap-0.5 rounded-md px-1.5 py-[3px]"
			class:bg-rating-good={isGood}
			class:bg-rating-average={!isGood}
		>
			<span class="text-[12px] font-medium leading-[140%] text-white">{rating}</span>
			<IconKidStar class="size-[9px] text-white" />
		</div>
		<!-- Подпись -->
		<div class="flex flex-col">
			<span
				class="text-[10px] font-semibold leading-3.5"
				class:text-rating-good={isGood}
				class:text-rating-average={!isGood}
			>{ratingLabel}</span>
			{#if reviews}
				<span class="text-[9px] leading-3 text-gray-500">{reviews}</span>
			{/if}
		</div>
	</div>
</div>
