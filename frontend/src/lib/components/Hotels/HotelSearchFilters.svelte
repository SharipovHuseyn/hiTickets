<script lang="ts">
	import { cn } from '$lib/utils';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import IconKidStar from '$lib/components/icons/IconKidStar.svelte';
	import { hotelSearchSortOptions, hotelSearchAmenityFilters } from '$lib/placeholder.data';

	interface Props {
		activeStars: number[];
		activePolicies: string[];
		activeAmenities: string[];
		sortBy: string;
		resultsCount: number;
		onStarToggle: (star: number) => void;
		onPolicyToggle: (policy: string) => void;
		onAmenityToggle: (amenity: string) => void;
		onSortChange: (sort: string) => void;
		onClearAll: () => void;
		className?: string;
	}

	let {
		activeStars,
		activePolicies,
		activeAmenities,
		sortBy,
		resultsCount,
		onStarToggle,
		onPolicyToggle,
		onAmenityToggle,
		onSortChange,
		onClearAll,
		className = ''
	}: Props = $props();

	const policyOptions = ['Завтрак включён', 'Бесплатная отмена', 'Оплата на месте'];
	const starOptions = [5, 4, 3, 2, 1];

	const hasActiveFilters = $derived(
		activeStars.length > 0 || activePolicies.length > 0 || activeAmenities.length > 0
	);

	const activeFilterTags = $derived([
		...activeStars.map((s) => ({ label: `${s} ★`, type: 'star', value: s })),
		...activePolicies.map((p) => ({ label: p, type: 'policy', value: p })),
		...activeAmenities.map((a) => ({ label: a, type: 'amenity', value: a }))
	]);

	function removeTag(tag: { type: string; value: string | number }) {
		if (tag.type === 'star') onStarToggle(tag.value as number);
		else if (tag.type === 'policy') onPolicyToggle(tag.value as string);
		else if (tag.type === 'amenity') onAmenityToggle(tag.value as string);
	}
</script>

<div class={cn('flex flex-col gap-5', className)}>
	<!-- Сортировка + счётчик -->
	<div class="flex flex-col gap-2">
		<div class="flex items-center justify-between gap-3">
			<p class="text-[14px] font-medium text-base-text-color">
				{resultsCount} вариантов
			</p>
			<select
				value={sortBy}
				onchange={(e) => onSortChange((e.target as HTMLSelectElement).value)}
				class="rounded-[9px] border border-gray-200 bg-white px-3 py-2 text-[13px] text-base-text-color focus:border-accent-blue focus:outline-none dark:border-gray-600 dark:bg-section-bg"
			>
				{#each hotelSearchSortOptions as option}
					<option value={option}>{option}</option>
				{/each}
			</select>
		</div>

		<!-- Активные теги-фильтры -->
		{#if hasActiveFilters}
			<div class="flex flex-wrap items-center gap-2">
				{#each activeFilterTags as tag}
					<button
						type="button"
						onclick={() => removeTag(tag)}
						class="flex items-center gap-1 rounded-[20px] border border-active-blue bg-selected-blue px-3 py-1 text-[12px] font-medium text-accent-blue transition-colors hover:bg-blue-100"
					>
						{tag.label}
						<svg class="size-3" viewBox="0 0 12 12" fill="none">
							<path d="M9 3L3 9M3 3l6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
						</svg>
					</button>
				{/each}
				<button
					type="button"
					onclick={onClearAll}
					class="text-[12px] text-gray-500 underline hover:text-accent-blue"
				>
					Сбросить всё
				</button>
			</div>
		{/if}
	</div>

	<hr class="border-gray-200 dark:border-gray-700" />

	<!-- Фильтр по звёздам -->
	<div class="flex flex-col gap-3">
		<p class="text-[14px] font-semibold text-base-text-color">Категория отеля</p>
		<div class="flex flex-wrap gap-2">
			{#each starOptions as star}
				<FilterCategoryButton
					selected={activeStars.includes(star)}
					onclick={() => onStarToggle(star)}
					class="flex items-center gap-1"
				>
					<span>{star}</span>
					<IconKidStar class="size-3 text-star-color" />
				</FilterCategoryButton>
			{/each}
		</div>
	</div>

	<hr class="border-gray-200 dark:border-gray-700" />

	<!-- Политики бронирования -->
	<div class="flex flex-col gap-3">
		<p class="text-[14px] font-semibold text-base-text-color">Условия бронирования</p>
		<div class="flex flex-col gap-2">
			{#each policyOptions as policy}
				<label class="flex cursor-pointer items-center gap-2.5">
					<input
						type="checkbox"
						checked={activePolicies.includes(policy)}
						onchange={() => onPolicyToggle(policy)}
						class="size-4 cursor-pointer accent-accent-blue"
					/>
					<span class="text-[13px] text-base-text-color">{policy}</span>
				</label>
			{/each}
		</div>
	</div>

	<hr class="border-gray-200 dark:border-gray-700" />

	<!-- Удобства -->
	<div class="flex flex-col gap-3">
		<p class="text-[14px] font-semibold text-base-text-color">Удобства</p>
		<div class="flex flex-col gap-2">
			{#each hotelSearchAmenityFilters as amenity}
				<label class="flex cursor-pointer items-center gap-2.5">
					<input
						type="checkbox"
						checked={activeAmenities.includes(amenity)}
						onchange={() => onAmenityToggle(amenity)}
						class="size-4 cursor-pointer accent-accent-blue"
					/>
					<span class="text-[13px] text-base-text-color">{amenity}</span>
				</label>
			{/each}
		</div>
	</div>
</div>
