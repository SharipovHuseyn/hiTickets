<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { cn } from '$lib/utils';
	import IconWifi from '$lib/components/icons/IconWifi.svelte';
	import IconTv from '$lib/components/icons/IconTv.svelte';
	import IconParking from '$lib/components/icons/IconParking.svelte';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import HotelRatingBadge from '$lib/components/Hotels/HotelRatingBadge.svelte';
	import type { Component } from 'svelte';

	interface Props {
		name: string;
		href: Pathname;
		location: string;
		stars: number;
		rating: number;
		ratingLabel: string;
		reviews?: string;
		amenities: string[];
		price: number;
		images: string[];
		className?: string;
	}

	let {
		name,
		href,
		location,
		stars,
		rating,
		ratingLabel,
		reviews = '',
		amenities,
		price,
		images,
		className = ''
	}: Props = $props();

	console.log('Amenities:', amenities);

	let currentImg = $state(0);

	function prevImg(e: MouseEvent) {
		e.preventDefault();
		currentImg = (currentImg - 1 + images.length) % images.length;
	}

	function nextImg(e: MouseEvent) {
		e.preventDefault();
		currentImg = (currentImg + 1) % images.length;
	}

	function formatPrice(n: number): string {
		return n.toLocaleString('ru-RU');
	}

	const amenityIconMap: Record<string, Component<{ class?: string }>> = {
		'Wi-Fi': IconWifi,
		ТВ: IconTv,
		Парковка: IconParking
	};

	const visibleAmenities = $derived(amenities.slice(0, 3));
	const extraCount = $derived(amenities.length > 3 ? amenities.length - 3 : 0);
</script>

<div class={cn('relative h-[392px] w-[288px] shrink-0 rounded-[13px] bg-section-bg', className)}>
	<!-- Изображение -->
	<div class="absolute inset-x-0 top-0 h-[216px] overflow-hidden rounded-t-[13px] bg-gray-600">
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover"
		/>

		<!-- Рейтинг-бейдж -->
		<div class="absolute top-[5px] left-[5px]">
			<HotelRatingBadge {rating} {ratingLabel} {reviews} />
		</div>

		<!-- Карусель: точки и стрелки (только если > 1 фото) -->
		{#if images.length > 1}
			<div class="absolute bottom-[33px] left-1/2 flex -translate-x-1/2 items-center gap-[7px]">
				{#each images as _image, i (i)}
					<div
						class={cn(
							'size-1.5 rounded-full transition-colors',
							i === currentImg ? 'bg-white' : 'bg-white/60'
						)}
					></div>
				{/each}
			</div>
			<!-- Стрелка назад -->
			<button
				onclick={prevImg}
				class="absolute top-[calc(50%-24px)] left-[15px] flex size-7 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Предыдущее фото"
			>
				<svg width="12" height="12" viewBox="0 0 20 20" fill="none">
					<path
						d="M12.5 15L7.5 10L12.5 5"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<!-- Стрелка вправо -->
			<button
				onclick={nextImg}
				class="absolute top-[calc(50%-24px)] right-[15px] flex size-7 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Следующее фото"
			>
				<svg width="12" height="12" viewBox="0 0 20 20" fill="none">
					<path
						d="M7.5 5L12.5 10L7.5 15"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
		{/if}
	</div>

	<!-- Контент-зона (перекрывает изображение снизу) -->
	<div
		class="absolute inset-x-0 top-[191px] h-[152px] rounded-t-[15px] bg-section-bg px-[15px] pt-[15px]"
	>
		<!-- Строка: звёзды + локация -->
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-[5px]">
				{#each { length: stars } as _, i (i)}
					<IconKidStar class="size-[13px] text-star-color" />
				{/each}
			</div>
			<span class="text-13 text-gray-500">{location}</span>
		</div>

		<!-- Название отеля -->
		<a
			href={resolve(href as any)}
			class="p1 mt-[7px] text-[17px] font-semibold text-black hover:text-accent-blue"
		>
			{name}
		</a>

		<!-- Удобства -->
		<div class="mt-2.5 flex items-center gap-[7px]">
			{#each visibleAmenities as amenity (amenity)}
				{@const Icon = amenityIconMap[amenity]}
				<div class="flex items-center gap-[5px] rounded-[7px] bg-chip-bg px-[7px] py-1">
					{#if Icon}
						<Icon class="shrink-0 text-accent-blue" />
					{/if}
					<span class="p4 text-gray-500">{amenity}</span>
				</div>
			{/each}
			{#if extraCount > 0}
				<div class="rounded-[7px] bg-chip-bg px-[7px] py-1">
					<span class="p4 text-gray-500">+{extraCount}</span>
				</div>
			{/if}
		</div>

		<!-- Цена -->
		<div class="mt-2.5 flex items-center gap-2.5">
			<span class="p1-medium text-color text-lg tablet:text-22 desktop:text-lg"
				>от {formatPrice(price)} ₽</span
			>
			<span class="p4 text-sm text-gray-600 dark:text-gray-400">за ночь</span>
		</div>
	</div>

	<!-- Кнопка "Выбрать даты" -->
	<a
		href={resolve(href as any)}
		class="card-bottom-action absolute inset-x-0 top-[343px] flex h-[49px] items-center justify-center rounded-[9px] bg-section-bg"
	>
		<span class="text-[16px] leading-[140%] font-medium text-accent-blue">Выбрать даты</span>
	</a>
</div>
