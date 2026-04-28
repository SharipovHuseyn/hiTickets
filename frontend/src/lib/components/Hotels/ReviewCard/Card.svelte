<script lang="ts">
	import RatingBadge from './RatingBadge.svelte';
	import IconYellowStar from './IconYellowStar.svelte';
	import * as Carousel from '$lib/components/ui/carousel/index.js';

	interface Props {
		starsCount: number;
		ratingValue: number;
		ratingTitle: string;
		reviewTotal: number;
		reviewerName: string;
		reviewText: string;
	}
	let {
		starsCount = 5,
		ratingValue = 8.7,
		ratingTitle = 'Очень хорошо',
		reviewTotal = 120,
		reviewerName = 'Максим',
		reviewText = 'Сайт удобный, цены приятные, а подтверждение пришло моментально. Отель полностью соответствовал описанию и фото. Очень доволен, буду рекомендовать друзьям!'
	}: Props = $props();
</script>

<Carousel.Item
	class="h-[366px] basis-4/5 flex flex-col gap-3 rounded-[15px] bg-white p-3.5 ps-2"
>
	<!-- rating badge -->
	<RatingBadge {ratingValue} {ratingTitle} {reviewTotal} />

	<!-- review data -->
	<div class="flex flex-col items-start justify-start gap-3">
		<!-- reviewer name and stars -->
		<div class="flex items-center justify-start gap-2">
			<!-- name -->
			<span class="text-[17px] font-medium">{reviewerName}</span>
			<!-- stars -->
			<div class="flex items-center gap-1">
				{#each Array(starsCount) as _, i (i)}
					<IconYellowStar key={i} />
				{/each}
			</div>
		</div>
		<!-- review text -->
		<p class="text-left text-sm text-gray-600">{reviewText}</p>
	</div>
</Carousel.Item>
