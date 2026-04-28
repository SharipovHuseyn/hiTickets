<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Carousel from '$lib/components/ui/carousel/index.js';
	import Card from '../ReviewCard/Card.svelte';

	let { reviews }: { reviews?: any[] } = $props();
</script>

<div class="grid w-full grid-cols-1 gap-2.5 tablet:hidden">
	<Carousel.Root class="w-full" opts={{ loop: true}}>
		<Carousel.Content class="gap-2">
			<Card
				starsCount={5}
				ratingValue={8.7}
				ratingTitle="Очень хорошо"
				reviewTotal={120}
				reviewerName="Максим"
				reviewText="Сайт удобный, цены приятные, а подтверждение пришло моментально. Отель полностью соответствовал описанию и фото. Очень доволен, буду рекомендовать друзьям!"
			/>
			<Card
				starsCount={4}
				ratingValue={7.5}
				ratingTitle="Хорошо"
				reviewTotal={80}
				reviewerName="Анна"
				reviewText="Отель хороший, но были некоторые проблемы с уборкой. В целом, рекомендую."
			/>
			<Card
				starsCount={3}
				ratingValue={5.0}
				ratingTitle="Средне"
				reviewTotal={50}
				reviewerName="Иван"
				reviewText="Отель не совсем соответствует описанию, были проблемы с кондиционером. Не рекомендую."
			/>
		</Carousel.Content>
	</Carousel.Root>
	<Button>
		<span class="w-full rounded-[10px] bg-white px-4 py-3 text-sm text-accent-blue"
			>Читать все отзывы ({reviews?.length || 0})</span
		>
	</Button>
</div>
