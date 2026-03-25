<script lang="ts">
	import { cn } from '$lib/utils';
	import HotelRatingBadge from '$lib/components/Hotels/HotelRatingBadge.svelte';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import type { HotelSearchResultData } from '$lib/placeholder.data';

	interface Props extends HotelSearchResultData {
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
		price,
		images,
		roomType,
		bedType,
		mealPolicy,
		cancellationPolicy,
		paymentPolicy,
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

	function formatPrice(n: number): string {
		return n.toLocaleString('ru-RU');
	}
</script>

<div class={cn('flex overflow-hidden rounded-[13px] bg-section-bg', className)}>
	<!-- Изображение слева -->
	<div class="relative h-full w-[140px] shrink-0 bg-gray-300 tablet:w-[220px]">
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover"
		/>

		<!-- Рейтинг-бейдж -->
		<div class="absolute left-[5px] top-[5px]">
			<HotelRatingBadge {rating} {ratingLabel} {reviews} />
		</div>

		<!-- Карусель -->
		{#if images.length > 1}
			<button
				onclick={prevImg}
				class="absolute left-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Предыдущее фото"
			>
				<svg width="10" height="10" viewBox="0 0 20 20" fill="none">
					<path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
				</svg>
			</button>
			<button
				onclick={nextImg}
				class="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Следующее фото"
			>
				<svg width="10" height="10" viewBox="0 0 20 20" fill="none">
					<path d="M7.5 5L12.5 10L7.5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
				</svg>
			</button>
		{/if}
	</div>

	<!-- Детали справа -->
	<div class="flex flex-1 flex-col gap-2 p-3 tablet:p-[15px]">
		<!-- Название + звёзды -->
		<div class="flex items-start justify-between gap-2">
			<div>
				<a
					{href}
					class="block text-[15px] font-semibold leading-snug text-base-text-color hover:text-accent-blue tablet:text-[17px]"
				>
					{name}
				</a>
				<div class="mt-1 flex items-center gap-[4px]">
					{#each { length: stars } as _}
						<IconKidStar class="size-[11px] text-star-color tablet:size-[13px]" />
					{/each}
				</div>
			</div>
		</div>

		<!-- Адрес -->
		<p class="text-[12px] leading-[1.4] text-gray-500 tablet:text-[14px]">{location}</p>

		<!-- Политики (питание / возврат / оплата) -->
		<div class="flex flex-wrap gap-x-3 gap-y-1">
			<!-- Питание -->
			<div class="flex items-center gap-1">
				<svg class="size-[13px] shrink-0 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
					<path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" stroke-width="0" fill="currentColor"/>
					<path d="M8 7v10M12 5v14M16 7v10" stroke-linecap="round"/>
				</svg>
				<span class="text-[10px] text-gray-500">{mealPolicy}</span>
			</div>
			<!-- Возврат -->
			<div class="flex items-center gap-1">
				<svg class="size-[13px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
					<path
						d="M9 14l-4-4 4-4M5 10h8a4 4 0 0 1 0 8h-1"
						stroke-linecap="round"
						stroke-linejoin="round"
						class={cancellationPolicy === 'Без возврата' ? 'text-red-400' : 'text-green-500'}
					/>
				</svg>
				<span
					class={cn('text-[10px]', cancellationPolicy === 'Без возврата' ? 'text-red-400' : 'text-green-500')}
				>{cancellationPolicy}</span>
			</div>
			<!-- Оплата -->
			<div class="flex items-center gap-1">
				<svg class="size-[13px] shrink-0 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
					<rect x="2" y="5" width="20" height="14" rx="2" stroke-linecap="round"/>
					<path d="M2 10h20" stroke-linecap="round"/>
				</svg>
				<span class="text-[10px] text-gray-500">{paymentPolicy}</span>
			</div>
		</div>

		<!-- Тип номера -->
		<div class="hidden tablet:block">
			<p class="text-[14px] leading-snug text-base-text-color">{roomType}</p>
			<p class="text-[12px] text-gray-500">{bedType}</p>
		</div>

		<!-- Цена + кнопка -->
		<div class="mt-auto flex items-end justify-between gap-2">
			<div>
				<p class="text-[17px] font-medium leading-tight text-base-text-color tablet:text-[20px]">
					{formatPrice(price)} ₽
				</p>
				<p class="text-[11px] text-gray-500">за ночь для 2 гостей</p>
			</div>
			<a
				{href}
				class="shrink-0 rounded-[9px] bg-accent-blue px-3 py-2 text-[13px] font-medium text-white transition-colors hover:bg-hover-blue active:bg-active-blue tablet:px-4 tablet:text-[14px]"
			>
				Выбрать номер
			</a>
		</div>
	</div>
</div>
