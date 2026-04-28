<script lang="ts">
	import IconLittleStar from './IconLittleStar.svelte';

	interface Props {
		ratingValue: number;
		ratingTitle: string;
		reviewTotal: number;
	}

	let { ratingValue = 8.7, ratingTitle = 'Очень хорошо', reviewTotal = 0 }: Props = $props();
</script>

<!-- rating badge -->
<div class="flex items-start gap-2.5 rounded-[9px] bg-white p-1 shadow-[0_8px_24px_rgba(149,157,165,0.2)] w-fit">
	<div
		class="flex h-[39px] w-[61px] items-center justify-center gap-1 rounded-md bg-rating-good px-1.5 py-0.75"
	>
		<span class="text-[18px] font-medium text-white">{ratingValue}</span>
		<IconLittleStar />
	</div>
	<div class="flex flex-col items-start justify-start">
		<span class="text-rating-good font-semibold text-[15px]">{ratingTitle}</span>
		<span class="text-accent-blue text-xs">{reviewTotal} отзывов</span>
	</div>
</div>
