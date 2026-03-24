<script lang="ts">
	import { cn } from '$lib/utils';
	import IconWifi from '$lib/components/icons/IconWifi.svelte';
	import IconTv from '$lib/components/icons/IconTv.svelte';
	import IconParking from '$lib/components/icons/IconParking.svelte';
	import type { Component } from 'svelte';

	interface Props {
		name: string;
		href: string;
		location: string;
		stars: number;
		rating: number;
		ratingLabel: string;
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
		amenities,
		price,
		images,
		className = ''
	}: Props = $props();

	let currentImg = $state(0);

	function prevImg(e: MouseEvent) {
		e.preventDefault();
		currentImg = (currentImg - 1 + images.length) % images.length;
	}

	function nextImg(e: MouseEvent) {
		e.preventDefault();
		currentImg = (currentImg + 1) % images.length;
	}

	const ratingColor = $derived(
		rating >= 8 ? 'bg-green-500' : rating >= 7 ? 'bg-yellow-400' : 'bg-red-500'
	);

	function formatPrice(n: number): string {
		return n.toLocaleString('ru-RU');
	}

	const amenityIconMap: Record<string, Component<{ class?: string }>> = {
		'Wi-Fi': IconWifi,
		'ТВ': IconTv,
		'Парковка': IconParking
	};

	const visibleAmenities = $derived(amenities.slice(0, 3));
	const extraCount = $derived(amenities.length > 3 ? amenities.length - 3 : 0);
</script>

<div class={cn('flex w-[288px] shrink-0 flex-col overflow-hidden rounded-[13px] bg-white shadow-sm', className)}>
	<!-- Изображение + карусель -->
	<div class="group relative h-[180px] overflow-hidden">
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover transition-transform duration-300"
		/>

		<!-- Рейтинг бейдж -->
		<div class={cn('absolute left-3 top-3 flex items-center gap-1 rounded-[6px] px-2 py-1', ratingColor)}>
			<span class="text-xs font-semibold text-white">{rating}</span>
			<span class="text-xs text-white">{ratingLabel}</span>
		</div>

		<!-- Стрелки карусели (только при hover и если > 1 изображения) -->
		{#if images.length > 1}
			<button
				onclick={prevImg}
				class="absolute top-1/2 left-2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white p-1.5 shadow transition hover:bg-gray-50 group-hover:flex"
				aria-label="Предыдущее фото"
			>
				<svg width="16" height="16" viewBox="0 0 20 20" fill="none">
					<path d="M12.5 15L7.5 10L12.5 5" stroke="#1A63FF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
				</svg>
			</button>
			<button
				onclick={nextImg}
				class="absolute top-1/2 right-2 z-10 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white p-1.5 shadow transition hover:bg-gray-50 group-hover:flex"
				aria-label="Следующее фото"
			>
				<svg width="16" height="16" viewBox="0 0 20 20" fill="none">
					<path d="M7.5 5L12.5 10L7.5 15" stroke="#1A63FF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
				</svg>
			</button>
		{/if}
	</div>

	<!-- Контент -->
	<div class="flex flex-col gap-2 p-3">
		<!-- Звёзды -->
		<div class="flex gap-0.5">
			{#each { length: stars } as _}
				<span class="text-sm text-yellow-400">★</span>
			{/each}
		</div>

		<!-- Локация -->
		<p class="p3 text-gray-500">{location}</p>

		<!-- Название -->
		<a {href} class="text-sm font-medium leading-snug text-black hover:text-accent-blue">
			{name}
		</a>

		<!-- Удобства -->
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			{#each visibleAmenities as amenity}
				{@const Icon = amenityIconMap[amenity]}
				<div class="flex items-center gap-1 text-gray-500">
					{#if Icon}
						<Icon class="size-4 shrink-0" />
					{/if}
					<span class="p3">{amenity}</span>
				</div>
			{/each}
			{#if extraCount > 0}
				<span class="p3 text-gray-400">+{extraCount}</span>
			{/if}
		</div>

		<!-- Цена -->
		<div class="flex items-baseline gap-1">
			<span class="text-sm font-semibold text-black">от {formatPrice(price)} ₽</span>
			<span class="p3 text-gray-500">за ночь</span>
		</div>

		<!-- CTA -->
		<a {href} class="p3 font-medium text-accent-blue hover:underline">
			Выбрать даты
		</a>
	</div>
</div>
