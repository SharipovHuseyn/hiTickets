<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { cn } from '$lib/utils';
	import HotelRatingBadge from '$lib/components/Hotels/HotelRatingBadge.svelte';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import type { HotelSearchResultData } from '$lib/placeholder.data';

	interface Props extends Omit<HotelSearchResultData, 'href'> {
		href: Pathname;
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

	const amenityIconPaths: Record<string, string> = {
		'Wi-Fi':
			'M1 9l2 2c4.97-4.97 13.03-4.97 18 0l2-2C16.93 2.93 7.08 2.93 1 9zm8 8l3 3 3-3c-1.65-1.66-4.34-1.66-6 0zm-4-4l2 2c2.76-2.76 7.24-2.76 10 0l2-2C15.14 9.14 8.87 9.14 5 13z',
		Парковка:
			'M13 3H6v18h4v-6h3c3.31 0 6-2.69 6-6s-2.69-6-6-6zm.2 8H10V7h3.2c1.1 0 2 .9 2 2s-.9 2-2 2z',
		Бассейн:
			'M22 21c-1.11 0-1.73-.37-2.18-.64-.37-.22-.6-.36-1.15-.36-.56 0-.78.13-1.15.36-.46.27-1.07.64-2.18.64s-1.73-.37-2.18-.64c-.37-.22-.6-.36-1.15-.36-.56 0-.78.13-1.15.36-.46.27-1.08.64-2.19.64-1.11 0-1.73-.37-2.18-.64-.37-.23-.6-.36-1.15-.36s-.78.13-1.15.36c-.46.27-1.08.64-2.19.64v-2c.56 0 .78-.13 1.15-.36.46-.27 1.08-.64 2.19-.64s1.73.37 2.18.64c.37.23.59.36 1.15.36.56 0 .78-.13 1.15-.36.46-.27 1.08-.64 2.19-.64 1.11 0 1.73.37 2.18.64.37.22.6.36 1.15.36s.78-.13 1.15-.36c.45-.27 1.07-.64 2.18-.64s1.73.37 2.18.64c.37.23.59.36 1.15.36v2h-.01zM9 12c1.65 0 3-1.35 3-3S10.65 6 9 6 6 7.35 6 9s1.35 3 3 3zm6.14.28L13 10.14l1.41-1.41 2.14 2.13-1.41 1.42zM15 6l-1.41 1.41L15 8.83l1.41-1.41L15 6zm5.66 2.34L18.24 5.9l-1.41 1.42 2.42 2.43 1.41-1.41z',
		Ресторан:
			'M18.3 2.28L17 3.57V1h-2v6.8l-1.47 1.46c-1.35-2.07-3.65-3.45-6.28-3.45C3.24 5.81 0 9.05 0 13.06V15h.78C1.24 17.28 3 19.1 5.25 19.74V23h2v-3.08c.25.05.5.08.75.08s.5-.03.75-.08V23h2v-3.26c2.25-.64 4.01-2.46 4.47-4.74H16v-1.94c0-.63-.07-1.25-.19-1.84L18.3 9.7l1.41 1.41 1.42-1.41-4.24-4.24 1.82-1.77 1.41 1.41 1.41-1.41-3.23-3.41zM8 18c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z',
		Фитнес:
			'M20.57 14.86L22 13.43 20.57 12 17 15.57 8.43 7 12 3.43 10.57 2 9.14 3.43 7.71 2 5.57 4.14 4.14 2.71 2.71 4.14l1.43 1.43L2 7.71l1.43 1.43L2 10.57 3.43 12 7 8.43 15.57 17 12 20.57 13.43 22l1.43-1.43L16.29 22l2.14-2.14 1.43 1.43 1.43-1.43-1.43-1.43L22 16.29z',
		Спа: 'M8.55 12c-1.07-.84-2.18-1.58-2.76-1.77-.7-.23-1.12-.03-1.43.26-.15.14-.47.47-.47.47l2.06 2.05c.78.78.78 2.05 0 2.83L4.7 17.09l.71.71 3.53-3.54.07-.07L8.55 12zm14.05-4.87c-.31-.31-.76-.38-1.15-.2l-3.06-3.06c.17-.39.1-.85-.2-1.15-.38-.38-1.01-.38-1.4 0L15.4 4.11l-.71-.71-1.41 1.41.71.71-.71.71-3.54 3.54-.71-.71-1.41 1.41.71.71L7 12.6l-.71-.71-1.41 1.41 5.65 5.65 1.41-1.41-.71-.71 1.38-1.39.07.07 3.54-3.54.71.71 1.41-1.42-.71-.7.71-.71.71.71 1.41-1.41-.71-.71 1.39-1.39c.19.02.39-.03.54-.18l1.41-1.41c.38-.38.38-1.02 0-1.4zM5 19H3v2h2v-2zm-2-2H1v2h2v-2zm4 4H5v2h2v-2z'
	};

	const visibleAmenities = $derived(amenities.slice(0, 3));
	const extraAmenities = $derived(amenities.length > 3 ? amenities.length - 3 : 0);
</script>

<!-- Mobile: vertical card (only below tablet) -->
<a
	href={resolve(href as any)}
	class={cn(
		'group block w-full overflow-hidden rounded-[13px] bg-white transition-shadow hover:shadow-md tablet:hidden',
		className
	)}
>
	<!-- Image section: 216px tall -->
	<div class="relative h-[216px] w-full overflow-hidden rounded-t-[13px] bg-[#515151]">
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover"
		/>

		<!-- Rating badge: top-left -->
		<div class="absolute top-2.5 left-2.5">
			<HotelRatingBadge {rating} {ratingLabel} {reviews} />
		</div>

		<!-- Free cancellation badge: top-right -->
		{#if cancellationPolicy !== 'Без возврата'}
			<div
				class="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-[7px] bg-[#E2EFE3] px-[7px] py-1"
			>
				<svg width="12" height="12" viewBox="0 0 24 24" fill="#4D9E53">
					<path
						d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"
					/>
				</svg>
				<span class="text-[11px] leading-3.5 text-[#4D9E53]">Бесплатная отмена</span>
			</div>
		{/if}

		<!-- Carousel dots -->
		{#if images.length > 1}
			<div class="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-[7px]">
				{#each images as image, i (`image-dot-${i}-${image}`)}
					<div
						class="h-1.5 w-1.5 rounded-full transition-colors"
						style="background: {i === currentImg ? 'white' : 'rgba(255,255,255,0.6)'}"
					></div>
				{/each}
			</div>

			<!-- Carousel prev/next buttons -->
			<button
				onclick={prevImg}
				class="absolute top-1/2 left-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Предыдущее фото"
			>
				<svg width="10" height="10" viewBox="0 0 20 20" fill="none">
					<path
						d="M12.5 15L7.5 10L12.5 5"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<button
				onclick={nextImg}
				class="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Следующее фото"
			>
				<svg width="10" height="10" viewBox="0 0 20 20" fill="none">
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

	<!-- Content section: overlaps image by 25px -->
	<div
		class="relative z-10 -mt-[25px] flex flex-col gap-2.5 rounded-t-[15px] bg-white px-[15px] pt-[15px] pb-[15px]"
	>
		<!-- Stars + location -->
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-[3px]">
				{#each Array.from({ length: stars }, (_, i) => i) as i (`mobile-star-${i}`)}
					<IconKidStar class="size-[13px] text-[#E27618]" />
				{/each}
			</div>
			<p class="line-clamp-1 min-w-0 flex-1 text-right text-[12px] leading-3.5 text-[#989898]">
				{location}
			</p>
		</div>

		<!-- Hotel name -->
		<p class="line-clamp-2 text-[17px] leading-[22px] font-semibold text-[#1D1D1B]">{name}</p>

		<!-- Amenity chips -->
		<div class="flex flex-wrap gap-1.5">
			{#each visibleAmenities as amenity (amenity)}
				<div class="flex items-center gap-[5px] rounded-[7px] bg-[#F3F9FF] px-[7px] py-1">
					{#if amenityIconPaths[amenity]}
						<svg width="14" height="14" viewBox="0 0 24 24" fill="#1A63FF" class="shrink-0">
							<path d={amenityIconPaths[amenity]} />
						</svg>
					{/if}
					<span class="text-[12px] leading-3.5 text-[#989898]">{amenity}</span>
				</div>
			{/each}
			{#if extraAmenities > 0}
				<div class="flex items-center rounded-[7px] bg-[#F3F9FF] px-[7px] py-1">
					<span class="text-[12px] leading-3.5 text-[#989898]">+{extraAmenities}</span>
				</div>
			{/if}
		</div>

		<!-- Price + button -->
		<div class="flex items-center justify-between gap-2">
			<div class="flex flex-col">
				<p class="text-[18px] leading-[22px] font-medium text-[#1D1D1B]">
					от {formatPrice(price)}&nbsp;₽
				</p>
				<p class="text-[12px] leading-3.5 text-[#989898]">за ночь для 2 гостей</p>
			</div>
			<div class="flex h-[39px] items-center justify-center rounded-[9px] bg-accent-blue px-[18px]">
				<span class="text-[12px] leading-[140%] font-medium text-white">Показать все номера</span>
			</div>
		</div>
	</div>
</a>

<!-- Tablet+: horizontal card -->
<div
	class={cn(
		'group hidden h-[278px] w-full overflow-hidden rounded-[13px] bg-white transition-shadow hover:shadow-md tablet:flex desktop:max-w-[673px]',
		className
	)}
>
	<!-- Image left: 140px mobile, 270px tablet+, rounded right -->
	<div
		class="relative h-full w-[140px] shrink-0 overflow-hidden rounded-r-[15px] bg-[#515151] tablet:w-[270px]"
	>
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover"
		/>

		<!-- Rating badge -->
		<div class="absolute top-[5px] left-[5px]">
			<HotelRatingBadge {rating} {ratingLabel} {reviews} />
		</div>

		<!-- Carousel -->
		{#if images.length > 1}
			<button
				onclick={prevImg}
				class="absolute top-1/2 left-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Предыдущее фото"
			>
				<svg width="10" height="10" viewBox="0 0 20 20" fill="none">
					<path
						d="M12.5 15L7.5 10L12.5 5"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<button
				onclick={nextImg}
				class="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-white text-accent-blue shadow-sm"
				aria-label="Следующее фото"
			>
				<svg width="10" height="10" viewBox="0 0 20 20" fill="none">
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

	<!-- Content right: padding 15px -->
	<div class="flex min-w-0 flex-1 flex-col gap-4 p-[15px]">
		<!-- Section 1: name + stars + address -->
		<div class="flex flex-col gap-2.5">
			<div class="flex flex-col gap-px">
				<a
					href={resolve(href as any)}
					class="line-clamp-1 block text-[17px] leading-[22px] font-semibold text-[#1D1D1B] transition-colors hover:text-accent-blue"
				>
					{name}
				</a>
				<div class="flex items-center gap-[5px]">
					{#each Array.from({ length: stars }, (_, i) => i) as i (`desktop-star-${i}`)}
						<IconKidStar class="size-[13px] text-[#E27618]" />
					{/each}
				</div>
			</div>

			<div class="flex items-start justify-between gap-[13px]">
				<p class="line-clamp-2 text-[14px] leading-4 text-[#989898]">{location}</p>
				<div class="hidden shrink-0 flex-wrap justify-end gap-1 tablet:flex" style="width: 101px">
					{#each amenities.slice(0, 6) as amenity (amenity)}
						{#if amenityIconPaths[amenity]}
							<svg
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="#1A63FF"
								class="shrink-0"
								aria-label={amenity}
							>
								<path d={amenityIconPaths[amenity]} />
							</svg>
						{/if}
					{/each}
				</div>
			</div>
		</div>

		<!-- Section 2: room card + button -->
		<div class="flex flex-col gap-[7px]">
			<!-- Room card with blue border: 104px -->
			<div class="relative h-[104px] overflow-hidden rounded-[10px] border border-[#B0CDFF]">
				<!-- Top: room type (left) + price (right) -->
				<div class="absolute inset-x-3.5 top-3 flex items-start justify-between gap-3">
					<div class="flex min-w-0 flex-col gap-[3px]">
						<p class="line-clamp-2 text-[14px] leading-[17px] text-black">{roomType}</p>
						<p class="text-[12px] leading-3.5 text-[#515151]">{bedType}</p>
					</div>
					<div class="flex shrink-0 flex-col items-end gap-1">
						<p class="text-[20px] leading-[22px] font-medium text-[#1D1D1B]">
							{formatPrice(price)}&nbsp;₽
						</p>
						<p class="text-[12px] leading-3.5 text-[#515151]">за ночь для 2 гостей</p>
					</div>
				</div>

				<!-- Policies: meal, cancellation, payment -->
				<div class="absolute bottom-3 left-3.5 flex items-center gap-3">
					<div class="flex items-end gap-1">
						<svg width="13" height="13" viewBox="0 0 24 24" fill="#515151">
							<path
								d="M18.3 2.28L17 3.57V1h-2v6.8l-1.47 1.46c-.58-.89-1.34-1.65-2.24-2.22L17 1.34 18.3 2.28zm-8.8 5.52C7.32 9.49 6 12.1 6 15c0 3.31 2.69 6 6 6s6-2.69 6-6c0-2.9-1.32-5.51-3.5-7.2L13 5.38V1h-2v4.38L9.5 7.8zM12 19c-2.21 0-4-1.79-4-4 0-1.5.83-2.81 2.06-3.51L12 13.07l1.94-1.58C15.17 12.19 16 13.5 16 15c0 2.21-1.79 4-4 4z"
							/>
						</svg>
						<span class="text-[10px] leading-3 text-[#515151]">{mealPolicy}</span>
					</div>
					<div class="flex items-end gap-1">
						<svg
							width="13"
							height="13"
							viewBox="0 0 24 24"
							fill={cancellationPolicy === 'Без возврата' ? '#E53935' : '#4D9E53'}
						>
							<path
								d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z"
							/>
						</svg>
						<span
							class="text-[10px] leading-3"
							style="color: {cancellationPolicy === 'Без возврата' ? '#E53935' : '#4D9E53'}"
							>{cancellationPolicy}</span
						>
					</div>
					<div class="flex items-end gap-1">
						<svg width="13" height="13" viewBox="0 0 24 24" fill="#515151">
							<path
								d="M20 4H4c-1.11 0-2 .89-2 2v12c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"
							/>
						</svg>
						<span class="text-[10px] leading-3 text-[#515151]">{paymentPolicy}</span>
					</div>
				</div>
			</div>

			<!-- Button: 43px, full width -->
			<a
				href={resolve(href as any)}
				class="flex h-[43px] items-center justify-center rounded-[9px] bg-accent-blue shadow-[0px_7px_29px_rgba(100,100,111,0.2)] transition-colors hover:bg-hover-blue active:bg-active-blue"
			>
				<span class="text-[14px] leading-[140%] font-medium text-white">Показать все номера</span>
			</a>
		</div>
	</div>
</div>
