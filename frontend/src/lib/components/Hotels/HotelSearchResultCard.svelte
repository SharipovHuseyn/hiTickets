<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Pathname } from '$app/types';
	import { cn, currencyData } from '$lib/utils';
	import HotelRatingBadge from '$lib/components/Hotels/HotelRatingBadge.svelte';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import type { HotelSearchCard } from '$lib/types/hotels';
	import { formatRatingLabel } from '$lib/types/hotels';

	interface Props {
		card: HotelSearchCard;
		href: Pathname;
		className?: string;
	}

	let { card, href, className = '' }: Props = $props();

	// Derived hotel data with fallbacks
	const name = $derived(card.hotel?.name ?? 'Отель');
	const stars = $derived(card.hotel?.starRating ?? 0);
	const images = $derived(
		card.hotel?.images?.length
			? card.hotel.images
			: [card.hotel?.primaryPhoto ?? '/country-placeholder.png']
	);
	const address = $derived(card.hotel?.address ?? '');
	// Room amenities from first room group (resolved with icon URLs from CMS)
	const roomAmenities = $derived(card.hotel?.roomAmenities ?? []);
	// Hotel metapolicies resolved from metapolicy_struct
	const metapolicies = $derived(card.hotel?.metapolicies ?? []);
	const rating = $derived(card.reviews.averageRating);
	const ratingLabel = $derived(rating !== null ? formatRatingLabel(rating) : '');
	const reviewCount = $derived(card.reviews.reviewCount);
	const reviewsText = $derived(reviewCount !== null ? `${reviewCount} отзывов` : '');
	const price = $derived(card.rate.price);
	const isPackage = $derived(card.rate.isPackage);
	const currencyCode = $derived(card.rate.currency ?? 'RUB');
	const currencySymbol = $derived(
		currencyData.find((c) => c.code === currencyCode)?.symbol ?? currencyCode
	);

	// Rate features (from ETG SERP if available)
	const meal = $derived(card.rate.meal);
	const freeCancellation = $derived(card.rate.freeCancellation);
	const paymentType = $derived(card.rate.paymentType);

	// Meal display helpers
	const MEAL_LABELS: Record<string, string> = {
		ro: 'Без питания',
		breakfast: 'Завтрак включён',
		half: 'Полупансион',
		full: 'Полный пансион',
		all: 'Всё включено',
	};
	const mealLabel = $derived(meal ? MEAL_LABELS[meal] ?? null : null);
	const hasMealIncluded = $derived(meal && meal !== 'ro');
	const desktopVisibleRoomAmenities = $derived(roomAmenities.slice(0, 3));
	const desktopVisibleMetapolicies = $derived(metapolicies.slice(0, 2));

	let currentImg = $state(0);

	function prevImg(e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		currentImg = (currentImg - 1 + images.length) % images.length;
	}

	function nextImg(e: MouseEvent) {
		e.preventDefault();
		e.stopPropagation();
		currentImg = (currentImg + 1) % images.length;
	}

	function formatPrice(n: number): string {
		return n.toLocaleString('ru-RU');
	}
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
		{#if rating !== null}
			<div class="absolute top-2.5 left-2.5">
				<HotelRatingBadge {rating} {ratingLabel} reviews={reviewsText} />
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
					<IconKidStar class="size-[13px] text-[#E27618]" data-testid={`mobile-star-${i}`} />
				{/each}
			</div>
			{#if address}
				<p class="line-clamp-1 min-w-0 flex-1 text-right text-[12px] leading-3.5 text-[#989898]">
					{address}
				</p>
			{/if}
		</div>

		<!-- Hotel name -->
		<p class="line-clamp-2 text-[17px] leading-[22px] font-semibold text-[#1D1D1B]">{name}</p>

		<!-- Room amenity icons (no text on mobile) -->
		{#if roomAmenities.length > 0}
			<div class="flex flex-wrap gap-1.5">
				{#each roomAmenities.slice(0, 4) as amenity (amenity.code)}
					<div
						class="flex items-center justify-center rounded-[7px] bg-[#F3F9FF] p-1.5"
						title={amenity.label}
					>
						{#if amenity.iconUrl}
							<img
								src={amenity.iconUrl}
								alt={amenity.label}
								width="16"
								height="16"
								class="size-4 shrink-0"
							/>
						{:else}
							<span class="text-[10px] text-[#989898]">{amenity.code}</span>
						{/if}
					</div>
				{/each}
				{#if roomAmenities.length > 4}
					<div class="flex items-center rounded-[7px] bg-[#F3F9FF] px-[7px] py-1">
						<span class="text-[12px] leading-3.5 text-[#989898]">+{roomAmenities.length - 4}</span>
					</div>
				{/if}
			</div>
		{/if}

		<!-- Metapolicy icons -->
		{#if metapolicies.length > 0}
			<div class="flex flex-wrap gap-1.5">
				{#each metapolicies.slice(0, 4) as policy (policy.code)}
					<div
						class="flex items-center justify-center rounded-[7px] bg-[#FFF7EC] p-1.5"
						title={policy.label}
					>
						{#if policy.iconUrl}
							<img
								src={policy.iconUrl}
								alt={policy.label}
								width="16"
								height="16"
								class="size-4 shrink-0"
							/>
						{:else}
							<span class="text-[10px] text-[#989898]">{policy.label}</span>
						{/if}
					</div>
				{/each}
				{#if metapolicies.length > 4}
					<div class="flex items-center rounded-[7px] bg-[#FFF7EC] px-[7px] py-1">
						<span class="text-[12px] leading-3.5 text-[#989898]">+{metapolicies.length - 4}</span>
					</div>
				{/if}
			</div>
		{/if}

		<!-- Rate feature badges (meal, cancellation, payment) -->
		{#if freeCancellation || hasMealIncluded || paymentType === 'at_property'}
			<div class="flex flex-wrap gap-1">
				{#if freeCancellation}
					<span class="rounded bg-green-50 px-1.5 py-0.5 text-[11px] text-green-700">
						Бесплатная отмена
					</span>
				{/if}
				{#if hasMealIncluded && mealLabel}
					<span class="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] text-orange-700">
						{mealLabel}
					</span>
				{/if}
				{#if paymentType === 'at_property'}
					<span class="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700">
						Оплата на месте
					</span>
				{/if}
			</div>
		{/if}

		<!-- Price + button -->
		<div class="flex items-center justify-between gap-2">
			<div class="flex flex-col">
				{#if isPackage || price === null}
					<p class="text-[16px] leading-[22px] font-medium text-[#989898]">Цена по запросу</p>
				{:else}
					<p class="text-[18px] leading-[22px] font-medium text-[#1D1D1B]">
						от {formatPrice(price)}&nbsp;{currencySymbol}
					</p>
					<p class="text-[12px] leading-3.5 text-[#989898]">за ночь</p>
				{/if}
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
		'group hidden w-full overflow-hidden rounded-[13px] bg-white transition-shadow hover:shadow-md tablet:flex desktop:max-w-[673px]',
		className
	)}
>
	<!-- Image left: 270px tablet+, rounded right -->
	<div class="relative h-full w-[270px] shrink-0 overflow-hidden rounded-r-[15px] bg-[#515151]">
		<img
			src={images[currentImg] ?? '/country-placeholder.png'}
			alt={name}
			class="h-full w-full object-cover"
		/>

		<!-- Rating badge -->
		{#if rating !== null}
			<div class="absolute top-[5px] left-[5px]">
				<HotelRatingBadge {rating} {ratingLabel} reviews={reviewsText} />
			</div>
		{/if}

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
	<div class="flex min-w-0 flex-1 flex-col justify-between p-[15px]">
		<!-- Section 1: name + stars + address + amenity icons -->
		<div class="flex flex-col gap-2.5">
			<div class="flex flex-col gap-px">
				<a
					href={resolve(href as any)}
					class="line-clamp-1 block text-[17px] leading-[22px] font-semibold text-[#1D1D1B] transition-colors hover:text-accent-blue"
				>
					{name}
				</a>
				{#if stars > 0}
					<div class="flex items-center gap-[5px]">
						{#each Array.from({ length: stars }, (_, i) => i) as i (`desktop-star-${i}`)}
							<IconKidStar class="size-[13px] text-[#E27618]" />
						{/each}
					</div>
				{/if}
			</div>

			<div class="flex items-start gap-[13px]">
				{#if address}
					<p class="line-clamp-2 text-[14px] leading-4 text-[#989898]">{address}</p>
				{/if}
			</div>

			{#if roomAmenities.length > 0}
				<div class="flex flex-wrap gap-1.5">
					{#each desktopVisibleRoomAmenities as amenity (amenity.code)}
						<div class="flex items-center gap-1.5 rounded-[7px] bg-[#F3F9FF] px-2 py-1">
							{#if amenity.iconUrl}
								<img
									src={amenity.iconUrl}
									alt=""
									aria-hidden="true"
									width="16"
									height="16"
									class="size-4 shrink-0"
								/>
							{/if}
							<span class="text-[12px] leading-4 text-[#515151]">{amenity.label}</span>
						</div>
					{/each}
					{#if roomAmenities.length > desktopVisibleRoomAmenities.length}
						<div class="flex items-center rounded-[7px] bg-[#F3F9FF] px-[7px] py-1">
							<span class="text-[12px] leading-3.5 text-[#989898]"
								>+{roomAmenities.length - desktopVisibleRoomAmenities.length}</span
							>
						</div>
					{/if}
				</div>
			{/if}

			{#if metapolicies.length > 0}
				<div class="flex flex-wrap gap-1.5">
					{#each desktopVisibleMetapolicies as policy (policy.code)}
						<div class="flex items-center gap-1.5 rounded-[7px] bg-[#FFF7EC] px-2 py-1">
							{#if policy.iconUrl}
								<img
									src={policy.iconUrl}
									alt=""
									aria-hidden="true"
									width="16"
									height="16"
									class="size-4 shrink-0"
								/>
							{/if}
							<span class="text-[12px] leading-4 text-[#515151]">{policy.label}</span>
						</div>
					{/each}
					{#if metapolicies.length > desktopVisibleMetapolicies.length}
						<div class="flex items-center rounded-[7px] bg-[#FFF7EC] px-[7px] py-1">
							<span class="text-[12px] leading-3.5 text-[#989898]"
								>+{metapolicies.length - desktopVisibleMetapolicies.length}</span
							>
						</div>
					{/if}
				</div>
			{/if}
		</div>

		<!-- Section 2: price + button -->
		<div class="flex flex-col gap-[7px]">
			<!-- Rate feature badges -->
			{#if freeCancellation || hasMealIncluded || paymentType === 'at_property'}
				<div class="flex flex-wrap gap-1">
					{#if freeCancellation}
						<span class="rounded bg-green-50 px-1.5 py-0.5 text-[11px] text-green-700">
							Бесплатная отмена
						</span>
					{/if}
					{#if hasMealIncluded && mealLabel}
						<span class="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] text-orange-700">
							{mealLabel}
						</span>
					{/if}
					{#if paymentType === 'at_property'}
						<span class="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700">
							Оплата на месте
						</span>
					{/if}
				</div>
			{/if}

			<!-- Price area -->
			<div
				class="flex items-center justify-between rounded-[10px] border border-[#B0CDFF] px-3.5 py-3"
			>
				{#if isPackage || price === null}
					<p class="text-[16px] leading-[22px] font-medium text-[#989898]">Цена по запросу</p>
				{:else}
					<div class="flex flex-col">
						<p class="text-[20px] leading-[22px] font-medium text-[#1D1D1B]">
							от {formatPrice(price)}&nbsp;{currencySymbol}
						</p>
						<p class="text-[12px] leading-3.5 text-[#515151]">за ночь</p>
					</div>
				{/if}
			</div>

			<!-- Button: full width -->
			<a
				href={resolve(href as any)}
				class="flex h-[43px] items-center justify-center rounded-[9px] bg-accent-blue shadow-[0px_7px_29px_rgba(100,100,111,0.2)] transition-colors hover:bg-hover-blue active:bg-active-blue"
			>
				<span class="text-[14px] leading-[140%] font-medium text-white">Показать все номера</span>
			</a>
		</div>
	</div>
</div>
