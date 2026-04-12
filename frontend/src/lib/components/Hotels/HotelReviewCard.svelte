<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { cn } from '$lib/utils';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import HotelRatingBadge from '$lib/components/Hotels/HotelRatingBadge.svelte';

	interface Props {
		hotelName: string;
		hotelHref: Pathname;
		hotelImg: string;
		location: string;
		rating: number;
		ratingLabel: string;
		reviews?: string;
		reviewerLabel: string;
		reviewStars: number;
		reviewText: string;
		className?: string;
	}

	let {
		hotelName,
		hotelHref,
		hotelImg,
		location,
		rating,
		ratingLabel,
		reviews = '',
		reviewerLabel,
		reviewStars,
		reviewText,
		className = ''
	}: Props = $props();
</script>

<div
	class={cn(
		'relative h-[353px] w-[288px] shrink-0 rounded-[13px] bg-section-bg p-[15px]',
		className
	)}
>
	<!-- Шапка: миниатюра отеля + информация -->
	<div class="flex gap-2.5">
		<img src={hotelImg} alt={hotelName} class="h-[74px] w-24 shrink-0 rounded-[7px] object-cover" />
		<div class="flex min-w-0 flex-col gap-[5px]">
			<p class="truncate text-13 leading-4 font-semibold text-base-text-color">{hotelName}</p>
			<p class="p4 text-gray-500">{location}</p>
			<HotelRatingBadge {rating} {ratingLabel} {reviews} className="w-fit" />
		</div>
	</div>

	<!-- Метка + звёзды -->
	<div class="mt-[13px] flex items-center gap-2">
		<span class="p2 font-semibold text-base-text-color">{reviewerLabel}</span>
		<div class="flex items-center gap-[3px]">
			{#each { length: reviewStars } as _, i (i)}
				<IconKidStar class="size-[13px] text-star-color" />
			{/each}
		</div>
	</div>

	<!-- Текст отзыва -->
	<p class="p3 mt-2.5 line-clamp-5 text-gray-600 dark:text-gray-400">{reviewText}</p>

	<!-- Кнопка «Подробнее» -->
	<a
		href={resolve(hotelHref as any)}
		class="card-bottom-action absolute inset-x-0 top-[304px] flex h-[49px] items-center justify-center rounded-[9px] bg-section-bg"
	>
		<span class="p2 font-medium text-accent-blue">Подробнее</span>
	</a>
</div>
