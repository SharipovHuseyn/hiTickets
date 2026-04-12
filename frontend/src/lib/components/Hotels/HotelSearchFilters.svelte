<script lang="ts">
	import { cn } from '$lib/utils';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import { hotelSearchSortOptions } from '$lib/placeholder.data';
	import { clickOutside } from '$lib/utils/clickOutside';

	export const PRICE_LIMIT = 50000;
	export const DISTANCE_LIMIT = 30;

	interface Props {
		activeStars: number[];
		activePolicies: string[];
		activeAmenities: string[];
		activePropertyTypes: string[];
		nearMetro: boolean;
		priceMin: number;
		priceMax: number;
		distanceMax: number;

		sortBy?: string;
		onStarToggle: (star: number) => void;
		onPolicyToggle: (policy: string) => void;
		onAmenityToggle: (amenity: string) => void;
		onPropertyTypeToggle: (type: string) => void;
		onMetroToggle: () => void;
		onPriceChange: (min: number, max: number) => void;
		onDistanceChange: (max: number) => void;
		onSortChange?: (sort: string) => void;
		onClearAll: () => void;
		showSort?: boolean;
		hideHeader?: boolean;
		className?: string;
	}

	let {
		activeStars,
		activePolicies,
		activeAmenities,
		activePropertyTypes,
		nearMetro,
		priceMin,
		priceMax,
		distanceMax,
		onStarToggle,
		onPolicyToggle,
		onAmenityToggle,
		onPropertyTypeToggle,
		onMetroToggle,
		onPriceChange,
		onDistanceChange,
		onClearAll,
		sortBy = '',
		onSortChange,
		showSort = false,
		hideHeader = false,
		className = ''
	}: Props = $props();

	// Состояние кастомного дропдауна сортировки
	let sortDropdownOpen = $state(false);

	// Состояние коллапса секций
	let openPropertyTypes = $state(true);
	let openDistance = $state(true);
	let openAmenities = $state(false);
	let openPolicies = $state(false);
	let openStars = $state(false);

	const propertyTypes = [
		'Хостелы, жилые помещения',
		'Отели, меблированные комнаты',
		'Апартаменты, квартиры',
		'Гостевые дома',
		'Санатории',
		'Курортные отели'
	];

	const amenityOptions = [
		'Wi-Fi',
		'Парковка',
		'Бассейн',
		'Фитнес',
		'Ресторан',
		'Спа',
		'Кондиционер'
	];
	const policyOptions = ['Завтрак включён', 'Бесплатная отмена', 'Оплата на месте'];
	const starOptions = [5, 4, 3, 2, 1];
	const starCounts: Record<number, number> = { 5: 445, 4: 12, 3: 76, 2: 77, 1: 77, 0: 888 };

	function handlePriceMinChange(e: Event) {
		const val = Number((e.target as HTMLInputElement).value);
		if (val < priceMax) onPriceChange(val, priceMax);
	}

	function handlePriceMaxChange(e: Event) {
		const val = Number((e.target as HTMLInputElement).value);
		if (val > priceMin) onPriceChange(priceMin, val);
	}

	const priceTrackStyle = $derived(
		`background: linear-gradient(to right, #E9E9E9 0%, #E9E9E9 ${(priceMin / PRICE_LIMIT) * 100}%, #1A63FF ${(priceMin / PRICE_LIMIT) * 100}%, #1A63FF ${(priceMax / PRICE_LIMIT) * 100}%, #E9E9E9 ${(priceMax / PRICE_LIMIT) * 100}%, #E9E9E9 100%)`
	);

	const distanceTrackStyle = $derived(
		`background: linear-gradient(to right, #1A63FF 0%, #1A63FF ${(distanceMax / DISTANCE_LIMIT) * 100}%, #E9E9E9 ${(distanceMax / DISTANCE_LIMIT) * 100}%, #E9E9E9 100%)`
	);
</script>

<div class={cn('flex flex-col gap-0 rounded-2xl bg-white', className)}>
	{#if !hideHeader}
		<!-- Заголовок фильтра -->
		<div class="flex items-center justify-between px-5 py-4">
			<div class="flex items-center gap-2">
				<svg
					width="18"
					height="14"
					viewBox="0 0 18 14"
					fill="none"
					xmlns="http://www.w3.org/2000/svg"
				>
					<path
						d="M0 1.5H18M3 7H15M6 12.5H12"
						stroke="#1A63FF"
						stroke-width="1.5"
						stroke-linecap="round"
					/>
				</svg>
				<span class="text-[16px] font-semibold text-[#1D1D1B]">Фильтр</span>
			</div>
			<button type="button" onclick={onClearAll} class="text-13 text-[#1A63FF] hover:underline">
				Сбросить
			</button>
		</div>
	{/if}

	<div class="flex flex-col gap-8 px-5 pt-2 pb-6">
		<!-- ── Цена за ночь ── -->
		<div class="flex flex-col gap-3">
			<div class="flex flex-col gap-2">
				<span class="text-[15px] font-semibold text-[#1D1D1B]">Цена за ночь в RUB</span>
				<div class="h-px bg-[#E6E7E8]"></div>
			</div>
			<!-- Инпуты мин/макс -->
			<div class="flex gap-2">
				<div class="flex h-[38px] flex-1 items-center rounded-[13px] bg-[#F4F4F4] px-5">
					<input
						type="number"
						value={priceMin}
						oninput={handlePriceMinChange}
						class="w-full [appearance:textfield] border-none bg-transparent text-13 leading-[120%] text-[#A5A9A9] outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
						placeholder="0"
					/>
				</div>
				<div class="flex h-[38px] flex-1 items-center rounded-[13px] bg-[#F4F4F4] px-5">
					<input
						type="number"
						value={priceMax}
						oninput={handlePriceMaxChange}
						class="w-full [appearance:textfield] border-none bg-transparent text-13 leading-[120%] text-[#A5A9A9] outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
						placeholder="50 000"
					/>
				</div>
			</div>
			<!-- Dual range slider -->
			<div class="relative h-6">
				<div
					class="absolute top-2.5 right-0 left-0 h-[3px] rounded-[10px]"
					style={priceTrackStyle}
				></div>
				<input
					type="range"
					min="0"
					max={PRICE_LIMIT}
					step="500"
					value={priceMin}
					oninput={handlePriceMinChange}
					class="range-thumb pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent"
				/>
				<input
					type="range"
					min="0"
					max={PRICE_LIMIT}
					step="500"
					value={priceMax}
					oninput={handlePriceMaxChange}
					class="range-thumb pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent"
				/>
			</div>
		</div>

		<!-- ── Сортировка (только мобильный оверлей) ── -->
		{#if showSort}
			<div class="flex flex-col gap-3">
				<div class="flex flex-col gap-2">
					<span class="text-[15px] font-semibold text-[#1D1D1B]">Сортировка</span>
					<div class="h-px bg-[#E6E7E8]"></div>
				</div>
				<div class="relative" use:clickOutside={() => (sortDropdownOpen = false)}>
					<button
						type="button"
						onclick={() => (sortDropdownOpen = !sortDropdownOpen)}
						class="flex h-[54px] w-full items-center justify-between rounded-[13px] bg-[#F4F4F4] px-5 text-[15px] text-[#1D1D1B]"
					>
						<span>{sortBy}</span>
						<svg
							class="shrink-0 transition-transform {sortDropdownOpen ? 'rotate-180' : ''}"
							width="12"
							height="8"
							viewBox="0 0 12 8"
							fill="none"
						>
							<path
								d="M1 1.5L6 6.5L11 1.5"
								stroke="#1A63FF"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					</button>
					{#if sortDropdownOpen}
						<div
							class="absolute top-[calc(100%+4px)] right-0 left-0 z-20 overflow-hidden rounded-[13px] bg-white shadow-lg"
						>
							{#each hotelSearchSortOptions as option (option)}
								<button
									type="button"
									onclick={() => {
										onSortChange?.(option);
										sortDropdownOpen = false;
									}}
									class="flex h-[46px] w-full items-center px-5 text-[15px] hover:bg-[#F4F4F4] {option ===
									sortBy
										? 'font-medium text-accent-blue'
										: 'text-[#1D1D1B]'}"
								>
									{option}
								</button>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		{/if}

		<!-- ── Тип жилья ── -->
		<div class="flex flex-col gap-3">
			<button
				type="button"
				onclick={() => (openPropertyTypes = !openPropertyTypes)}
				class="flex items-center justify-between"
			>
				<span class="text-[15px] font-semibold text-[#1D1D1B]">Тип жилья</span>
				<svg
					width="14"
					height="8"
					viewBox="0 0 14 8"
					fill="none"
					class="transition-transform {!openPropertyTypes ? 'rotate-180' : ''}"
				>
					<path
						d="M1 7L7 1L13 7"
						stroke="#1A63FF"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<div class="h-px bg-[#E6E7E8]"></div>
			{#if openPropertyTypes}
				<div class="flex flex-col gap-2">
					{#each propertyTypes as type (type)}
						<button
							type="button"
							class="flex w-full cursor-pointer items-center gap-3 text-left"
							onclick={() => onPropertyTypeToggle(type)}
							aria-pressed={activePropertyTypes.includes(type)}
						>
							<div
								class={cn(
									'flex size-5 shrink-0 items-center justify-center rounded-md border border-[#C3C3C3]',
									activePropertyTypes.includes(type) && 'border-accent-blue bg-accent-blue'
								)}
							>
								{#if activePropertyTypes.includes(type)}
									<svg width="11" height="8" viewBox="0 0 11 8" fill="none">
										<path
											d="M1 4L4 7L10 1"
											stroke="white"
											stroke-width="1.5"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
								{/if}
							</div>
							<span class="min-w-0 flex-1 text-13 text-[#1D1D1B]">{type}</span>
							<span class="shrink-0 text-[12px] text-[#898F9A]">788</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- ── Расстояние от центра ── -->
		<div class="flex flex-col gap-3">
			<button
				type="button"
				onclick={() => (openDistance = !openDistance)}
				class="flex items-center justify-between"
			>
				<span class="text-[15px] font-semibold text-[#1D1D1B]">Расстояние от центра</span>
				<svg
					width="14"
					height="8"
					viewBox="0 0 14 8"
					fill="none"
					class="transition-transform {!openDistance ? 'rotate-180' : ''}"
				>
					<path
						d="M1 7L7 1L13 7"
						stroke="#1A63FF"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<div class="h-px bg-[#E6E7E8]"></div>
			{#if openDistance}
				<div class="flex flex-col gap-3">
					<div class="flex h-[47px] items-center rounded-[13px] bg-[#F4F4F4] px-4">
						<span class="text-[14px] text-[#1D1D1B]">{distanceMax} км</span>
					</div>
					<div class="relative h-6">
						<div
							class="absolute top-2.5 right-0 left-0 h-[3px] rounded-[10px]"
							style={distanceTrackStyle}
						></div>
						<input
							type="range"
							min="1"
							max={DISTANCE_LIMIT}
							step="1"
							value={distanceMax}
							oninput={(e) => onDistanceChange(Number((e.target as HTMLInputElement).value))}
							class="range-thumb pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent"
						/>
					</div>
					<!-- Рядом с метро -->
					<button
						type="button"
						class="flex w-full cursor-pointer items-center gap-3 text-left"
						onclick={() => onMetroToggle()}
						aria-pressed={nearMetro}
					>
						<div
							class={cn(
								'flex size-5 shrink-0 items-center justify-center rounded-md border border-[#C3C3C3]',
								nearMetro && 'border-accent-blue bg-accent-blue'
							)}
						>
							{#if nearMetro}
								<svg width="11" height="8" viewBox="0 0 11 8" fill="none">
									<path
										d="M1 4L4 7L10 1"
										stroke="white"
										stroke-width="1.5"
										stroke-linecap="round"
										stroke-linejoin="round"
									/>
								</svg>
							{/if}
						</div>
						<span class="text-13 text-[#1D1D1B]">Рядом с метро</span>
					</button>
				</div>
			{/if}
		</div>

		<!-- ── Услуги и удобства ── -->
		<div class="flex flex-col gap-3">
			<button
				type="button"
				onclick={() => (openAmenities = !openAmenities)}
				class="flex items-center justify-between"
			>
				<span class="text-[15px] font-semibold text-[#1D1D1B]">Услуги и удобства</span>
				<svg
					width="14"
					height="8"
					viewBox="0 0 14 8"
					fill="none"
					class="transition-transform {!openAmenities ? 'rotate-180' : ''}"
				>
					<path
						d="M1 7L7 1L13 7"
						stroke="#1A63FF"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<div class="h-px bg-[#E6E7E8]"></div>
			{#if openAmenities}
				<div class="flex flex-col gap-2">
					{#each amenityOptions as amenity (amenity)}
						<button
							type="button"
							class="flex w-full cursor-pointer items-center gap-3 text-left"
							onclick={() => onAmenityToggle(amenity)}
							aria-pressed={activeAmenities.includes(amenity)}
						>
							<div
								class={cn(
									'flex size-5 shrink-0 items-center justify-center rounded-md border border-[#C3C3C3]',
									activeAmenities.includes(amenity) && 'border-accent-blue bg-accent-blue'
								)}
							>
								{#if activeAmenities.includes(amenity)}
									<svg width="11" height="8" viewBox="0 0 11 8" fill="none">
										<path
											d="M1 4L4 7L10 1"
											stroke="white"
											stroke-width="1.5"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
								{/if}
							</div>
							<span class="text-13 text-[#1D1D1B]">{amenity}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- ── Условия бронирования ── -->
		<div class="flex flex-col gap-3">
			<button
				type="button"
				onclick={() => (openPolicies = !openPolicies)}
				class="flex items-center justify-between"
			>
				<span class="text-[15px] font-semibold text-[#1D1D1B]">Условия бронирования</span>
				<svg
					width="14"
					height="8"
					viewBox="0 0 14 8"
					fill="none"
					class="transition-transform {!openPolicies ? 'rotate-180' : ''}"
				>
					<path
						d="M1 7L7 1L13 7"
						stroke="#1A63FF"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<div class="h-px bg-[#E6E7E8]"></div>
			{#if openPolicies}
				<div class="flex flex-col gap-2">
					{#each policyOptions as policy (policy)}
						<button
							type="button"
							class="flex w-full cursor-pointer items-center gap-3 text-left"
							onclick={() => onPolicyToggle(policy)}
							aria-pressed={activePolicies.includes(policy)}
						>
							<div
								class={cn(
									'flex size-5 shrink-0 items-center justify-center rounded-md border border-[#C3C3C3]',
									activePolicies.includes(policy) && 'border-accent-blue bg-accent-blue'
								)}
							>
								{#if activePolicies.includes(policy)}
									<svg width="11" height="8" viewBox="0 0 11 8" fill="none">
										<path
											d="M1 4L4 7L10 1"
											stroke="white"
											stroke-width="1.5"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
								{/if}
							</div>
							<span class="text-13 text-[#1D1D1B]">{policy}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<!-- ── Звёзды ── -->
		<div class="flex flex-col gap-3">
			<button
				type="button"
				onclick={() => (openStars = !openStars)}
				class="flex items-center justify-between"
			>
				<span class="text-[15px] font-semibold text-[#1D1D1B]">Звёзды</span>
				<svg
					width="14"
					height="8"
					viewBox="0 0 14 8"
					fill="none"
					class="transition-transform {!openStars ? 'rotate-180' : ''}"
				>
					<path
						d="M1 7L7 1L13 7"
						stroke="#1A63FF"
						stroke-width="1.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>
			<div class="h-px bg-[#E6E7E8]"></div>
			{#if openStars}
				<div class="flex flex-col gap-2">
					{#each starOptions as star (star)}
						<button
							type="button"
							class="flex w-full cursor-pointer items-center gap-3 text-left"
							onclick={() => onStarToggle(star)}
							aria-pressed={activeStars.includes(star)}
						>
							<div
								class={cn(
									'flex size-5 shrink-0 items-center justify-center rounded-md border border-[#C3C3C3]',
									activeStars.includes(star) && 'border-accent-blue bg-accent-blue'
								)}
							>
								{#if activeStars.includes(star)}
									<svg width="11" height="8" viewBox="0 0 11 8" fill="none">
										<path
											d="M1 4L4 7L10 1"
											stroke="white"
											stroke-width="1.5"
											stroke-linecap="round"
											stroke-linejoin="round"
										/>
									</svg>
								{/if}
							</div>
							<div class="flex flex-1 items-center gap-0.5">
								{#each Array(star), index (index)}
									<IconKidStar class="size-[18px] text-star-color" />
								{/each}
							</div>
							<span class="shrink-0 text-[12px] text-[#898F9A]">{starCounts[star]}</span>
						</button>
					{/each}
					<!-- Без звёзд -->
					<button
						type="button"
						class="flex w-full cursor-pointer items-center gap-3 text-left"
						onclick={() => onStarToggle(0)}
						aria-pressed={activeStars.includes(0)}
					>
						<div
							class={cn(
								'flex size-5 shrink-0 items-center justify-center rounded-md border border-[#C3C3C3]',
								activeStars.includes(0) && 'border-accent-blue bg-accent-blue'
							)}
						>
							{#if activeStars.includes(0)}
								<svg width="11" height="8" viewBox="0 0 11 8" fill="none">
									<path
										d="M1 4L4 7L10 1"
										stroke="white"
										stroke-width="1.5"
										stroke-linecap="round"
										stroke-linejoin="round"
									/>
								</svg>
							{/if}
						</div>
						<div class="flex flex-1 items-center gap-1">
							<IconKidStar class="size-[18px] text-star-color" />
							<span class="text-13 text-[#1D1D1B]">или без звёзд</span>
						</div>
						<span class="shrink-0 text-[12px] text-[#898F9A]">{starCounts[0]}</span>
					</button>
				</div>
			{/if}
		</div>
	</div>
</div>

<style>
	/* Кастомный ползунок (скрываем дефолтный стиль) */
	.range-thumb::-webkit-slider-thumb {
		pointer-events: all;
		-webkit-appearance: none;
		appearance: none;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: #1a63ff;
		border: 2px solid white;
		box-shadow: 0 1px 4px rgba(26, 99, 255, 0.4);
		cursor: pointer;
	}
	.range-thumb::-moz-range-thumb {
		pointer-events: all;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: #1a63ff;
		border: 2px solid white;
		box-shadow: 0 1px 4px rgba(26, 99, 255, 0.4);
		cursor: pointer;
	}
	.range-thumb::-webkit-slider-runnable-track {
		background: transparent;
	}
	.range-thumb::-moz-range-track {
		background: transparent;
	}
	/* Убираем outline при фокусе */
	.range-thumb:focus {
		outline: none;
	}
</style>
