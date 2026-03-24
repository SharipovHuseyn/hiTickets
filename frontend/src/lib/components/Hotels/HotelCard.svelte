<script lang="ts">
	import { cn } from '$lib/utils';
	import IconWifi from '$lib/components/icons/IconWifi.svelte';
	import IconTv from '$lib/components/icons/IconTv.svelte';
	import IconParking from '$lib/components/icons/IconParking.svelte';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import type { Component } from 'svelte';

	interface Props {
		name: string;
		href: string;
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

	let currentImg = $state(0);

	function prevImg(e: MouseEvent) {
		e.preventDefault();
		currentImg = (currentImg - 1 + images.length) % images.length;
	}

	function nextImg(e: MouseEvent) {
		e.preventDefault();
		currentImg = (currentImg + 1) % images.length;
	}

	const badgeColor = $derived(rating >= 8 ? '#4D9E53' : '#DC8407');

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

<div class={cn('relative h-[392px] w-[288px] shrink-0 rounded-[13px] bg-white', className)}>

	<!-- Изображение -->
	<div class="absolute inset-x-0 top-0 h-[216px] overflow-hidden rounded-t-[13px] bg-[#515151]">
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover"
		/>

		<!-- Рейтинг-бейдж -->
		<div class="absolute left-[5px] top-[5px] rounded-[9px] bg-white p-1">
			<div class="flex items-center gap-[6px] pr-[6px]">
				<!-- Цветной бейдж со счётом -->
				<div
					class="flex items-center gap-[2px] rounded-[6px] px-[6px] py-[3px]"
					style="background-color: {badgeColor}"
				>
					<span class="text-[12px] font-medium leading-[140%] text-white">{rating}</span>
					<IconKidStar class="size-[9px] text-white" />
				</div>
				<!-- Подпись -->
				<div class="flex flex-col">
					<span
						class="text-[10px] font-semibold leading-[14px]"
						style="color: {badgeColor}"
					>{ratingLabel}</span>
					{#if reviews}
						<span class="text-[9px] leading-[12px] text-[#989898]">{reviews}</span>
					{/if}
				</div>
			</div>
		</div>

		<!-- Карусель: точки (только если > 1 фото) -->
		{#if images.length > 1}
			<div class="absolute bottom-[33px] left-1/2 flex -translate-x-1/2 items-center gap-[7px]">
				{#each images as _, i}
					<div
						class="size-[6px] rounded-full"
						style="background-color: {i === currentImg ? '#FFFFFF' : 'rgba(255,255,255,0.6)'}"
					></div>
				{/each}
			</div>
			<!-- Стрелка вправо -->
			<button
				onclick={nextImg}
				class="absolute right-[15px] flex size-[28px] items-center justify-center rounded-full bg-white shadow"
				style="top: calc(50% - 24px)"
				aria-label="Следующее фото"
			>
				<svg width="12" height="12" viewBox="0 0 20 20" fill="none">
					<path d="M7.5 5L12.5 10L7.5 15" stroke="#1A63FF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
				</svg>
			</button>
		{/if}
	</div>

	<!-- Контент-зона (перекрывает изображение снизу) -->
	<div class="absolute inset-x-0 top-[191px] h-[152px] rounded-[15px_15px_0_0] bg-white px-[15px] pt-[15px]">

		<!-- Строка: звёзды + локация -->
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-[5px]">
				{#each { length: stars } as _}
					<IconKidStar class="size-[13px] text-[#E27618]" />
				{/each}
			</div>
			<span class="text-[13px] leading-[15px] text-[#989898]">{location}</span>
		</div>

		<!-- Название отеля -->
		<a {href} class="mt-[7px] block text-[17px] font-semibold leading-[22px] text-[#1D1D1B] hover:text-accent-blue">
			{name}
		</a>

		<!-- Удобства -->
		<div class="mt-[10px] flex items-center gap-[7px]">
			{#each visibleAmenities as amenity}
				{@const Icon = amenityIconMap[amenity]}
				<div class="flex items-center gap-[5px] rounded-[7px] bg-[#F3F9FF] px-[7px] py-[4px]">
					{#if Icon}
						<Icon class="shrink-0 text-accent-blue" />
					{/if}
					<span class="text-[12px] leading-[14px] text-[#696969]">{amenity}</span>
				</div>
			{/each}
			{#if extraCount > 0}
				<div class="rounded-[7px] bg-[#F3F9FF] px-[7px] py-[4px]">
					<span class="text-[12px] leading-[14px] text-[#696969]">+{extraCount}</span>
				</div>
			{/if}
		</div>

		<!-- Цена -->
		<div class="mt-[10px] flex items-center gap-[10px]">
			<span class="text-[18px] font-medium leading-[22px] text-[#1D1D1B]">от {formatPrice(price)} ₽</span>
			<span class="text-[14px] leading-[16px] text-[#515151]">за ночь</span>
		</div>
	</div>

	<!-- Кнопка "Выбрать даты" -->
	<a
		{href}
		class="absolute inset-x-0 top-[343px] flex h-[49px] items-center justify-center rounded-[9px] bg-white"
		style="box-shadow: 0px 7px 29px rgba(100, 100, 111, 0.2); clip-path: inset(-40px 0 0 0)"
	>
		<span class="text-[16px] font-medium leading-[140%] text-accent-blue">Выбрать даты</span>
	</a>
</div>
