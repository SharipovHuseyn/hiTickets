<script lang="ts">
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { Label, RadioGroup } from 'bits-ui';
	import type { DayPrice, FilterType, PriceCategory } from '$lib/types/tickets-calendar';
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';

	interface Props {
		/** Month name to display (e.g., "Август 2025") */
		monthName: string;
		/** Array of price data for each day */
		prices?: DayPrice[];
		/** Callback when next month button is clicked */
		onNextMonth?: () => void;
		/** Current filter selection */
		filterType?: FilterType;
	}

	let {
		monthName = 'Август 2025',
		prices = [],
		onNextMonth = () => {},
		filterType = $bindable<FilterType>('one-way')
	}: Props = $props();

	const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

	// Generate calendar grid (5 weeks x 7 days = 35 cells)
	const calendarGrid = $derived(() => {
		const grid: (DayPrice | null)[] = [];
		const priceMap = new Map(prices.map((p) => [p.day, p]));

		for (let i = 0; i < 35; i++) {
			const day = i + 1;
			grid.push(priceMap.get(day) || null);
		}

		return grid;
	});

	const getCategoryClass = (category: PriceCategory | undefined) => {
		switch (category) {
			case 'cheap':
				return 'bg-(--ticket-cheap) text-white';
			case 'fastest':
				return 'bg-(--ticket-fastest) text-white';
			case 'expensive':
				return 'bg-(--ticket-expensive) text-white';
			default:
				return 'bg-white/50 text-[var(--black)]';
		}
	};
</script>

<div class="flex gap-[9px]">
	<!-- First Column: Filters -->
	<div class="flex w-[241px] flex-col gap-[9px]">
		<!-- Month Header -->
		<div class="flex h-[54px] items-center rounded-2xl bg-white px-[31px]">
			<button
				type="button"
				onclick={onNextMonth}
				class="text-accent-blue hover:text-hover-blue flex items-center gap-2.5 transition-colors"
			>
				<IconCalendar />
				<span class="text-[19px] font-medium leading-[120%]">{monthName}</span>
				<IconChevronRight class="h-6 w-6" />
			</button>
		</div>

		<!-- Filters Body -->
		<div class="h-[376px] rounded-2xl bg-white px-[25px] py-[25px]">
			<!-- Radio Button Group -->
			<RadioGroup.Root bind:value={filterType} class="mb-[92px] flex flex-col gap-[25px]">
				<div class="flex cursor-pointer items-center gap-2.5">
					<RadioGroup.Item
						id="one-way"
						value="one-way"
						class="data-[state=checked]:border-accent-blue flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-400 transition-colors"
					>
						{#snippet children({ checked })}
							{#if checked}
								<div class="bg-accent-blue h-2.5 w-2.5 rounded-full"></div>
							{/if}
						{/snippet}
					</RadioGroup.Item>
					<Label.Root
						for="one-way"
						class="data-[state=checked]:text-accent-blue cursor-pointer text-base leading-[140%] text-black"
					>
						В одну сторону
					</Label.Root>
				</div>

				<div class="flex cursor-pointer items-center gap-2.5">
					<RadioGroup.Item
						id="round-trip"
						value="round-trip"
						class="data-[state=checked]:border-accent-blue flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-400 transition-colors"
					>
						{#snippet children({ checked })}
							{#if checked}
								<div class="bg-accent-blue h-2.5 w-2.5 rounded-full"></div>
							{/if}
						{/snippet}
					</RadioGroup.Item>
					<Label.Root for="round-trip" class="cursor-pointer text-base leading-[140%] text-black">
						Туда и обратно
					</Label.Root>
				</div>

				<div class="flex cursor-pointer items-center gap-2.5">
					<RadioGroup.Item
						id="direct-only"
						value="direct-only"
						class=" 
						data-[state=checked]:border-accent-blue 
						flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-400 transition-colors"
					>
						{#snippet children({ checked })}
							{#if checked}
								<div class="bg-accent-blue h-2.5 w-2.5 rounded-full"></div>
							{/if}
						{/snippet}
					</RadioGroup.Item>
					<Label.Root for="direct-only" class="cursor-pointer text-base leading-[140%] text-black">
						Только прямые<br />рейсы
					</Label.Root>
				</div>
			</RadioGroup.Root>

			<!-- Color Legend -->
			<div class="flex flex-col gap-[15px]">
				<div class="flex items-center gap-[18px]">
					<div class="bg-(--ticket-cheap) h-[13px] w-[13px] rounded-full"></div>
					<span class="text-base leading-[140%] text-black">Самые выгодные</span>
				</div>

				<div class="flex items-center gap-[18px]">
					<div class="bg-(--ticket-fastest) h-[13px] w-[13px] rounded-full"></div>
					<span class="text-base leading-[140%] text-black">Самые быстрые</span>
				</div>

				<div class="flex items-center gap-[18px]">
					<div class="bg-(--ticket-expensive) h-[13px] w-[13px] rounded-full"></div>
					<span class="text-base leading-[140%] text-black">Пиковые цены</span>
				</div>
			</div>
		</div>
	</div>

	<!-- Second Column: Calendar Grid -->
	<div class="flex w-[950px] flex-col gap-[9px]">
		<!-- Week Day Headers -->
		<div class="flex gap-[9px]">
			{#each weekDays as day}
				<div class="flex h-[54px] w-32 items-center justify-center rounded-2xl bg-[#F7F8FA]">
					<span class="text-lg font-medium leading-[140%] text-gray-500">{day}</span>
				</div>
			{/each}
		</div>

		<!-- Calendar Rows -->
		{#each { length: 5 } as _, weekIndex}
			<div class="flex gap-[9px]">
				{#each { length: 7 } as _, dayIndex}
					{@const cellIndex = weekIndex * 7 + dayIndex}
					{@const dayData = calendarGrid()[cellIndex]}

					<div
						class="relative h-[68px] w-32 rounded-2xl {getCategoryClass(
							dayData?.category
						)} px-[15px] py-2.5"
					>
						{#if dayData?.day}
							<div class="text-base font-medium leading-[140%]">
								{dayData.day}
							</div>
							{#if dayData.price}
								<div class="mt-1.5 text-[15px] font-medium leading-[140%]">
									от {dayData.price.toLocaleString('ru-RU')} ₽
								</div>
							{/if}
						{/if}
					</div>
				{/each}
			</div>
		{/each}
	</div>
</div>
