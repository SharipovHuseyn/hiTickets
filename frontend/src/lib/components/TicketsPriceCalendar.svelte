<script lang="ts">
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { Label, RadioGroup } from 'bits-ui';
	import type { DayPrice, FilterType, PriceCategory } from '$lib/types/tickets-calendar';
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		/** Month name to display (e.g., "Август 2025") */
		monthName: string;
		/** Array of price data for each day */
		prices?: DayPrice[];
		/** Callback when next month button is clicked */
		onNextMonth?: () => void;
		/** Callback when previous month button is clicked */
		onPrevMonth?: () => void;
		/** Current filter selection */
		filterType?: FilterType;
		skeleton?: boolean;
	}

	let {
		monthName = '',
		prices = [],
		onNextMonth = () => {},
		onPrevMonth = () => {},
		filterType = $bindable<FilterType>('one-way'),
		skeleton = false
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
</script>

<div class="flex flex-col items-center justify-center gap-[9px] desktop:flex-row">
	<!-- First Column: Filters -->
	<div class="flex w-full flex-col gap-[9px] desktop:w-[241px]">
		<!-- Month Header -->
		<div
			class={cn(
				'flex h-[54px] items-center justify-between rounded-2xl bg-white px-4',
				skeleton && 'animate-pulse bg-white *:invisible'
			)}
		>
			<button
				type="button"
				onclick={onPrevMonth}
				class="flex cursor-pointer items-center gap-2.5 text-accent-blue transition-colors hover:text-hover-blue"
			>
				<IconChevronRight class="h-6 w-6 rotate-180" />
			</button>
			<div class="inline-flex items-center gap-2.25">
				<IconCalendar />
				<span class="text-[19px] font-medium text-accent-blue">{monthName}</span>
			</div>
			<button
				type="button"
				onclick={onNextMonth}
				class="flex cursor-pointer items-center gap-2.5 text-accent-blue transition-colors hover:text-hover-blue"
			>
				<IconChevronRight class="h-6 w-6" />
			</button>
		</div>

		<!-- Filters Body -->
		<div
			class={cn(
				'flex flex-col rounded-2xl bg-white p-6.25 tablet:flex-row tablet:items-center desktop:h-[376px] desktop:flex-col desktop:items-start desktop:justify-between desktop:px-[25px]',
				skeleton && 'animate-pulse bg-white *:invisible'
			)}
		>
			<!-- Radio Button Group -->
			<RadioGroup.Root
				bind:value={filterType}
				class="flex w-full flex-col gap-[25px] tablet:flex-row tablet:items-center tablet:justify-between desktop:flex-col desktop:items-start"
			>
				<div class="flex cursor-pointer items-center gap-2.5">
					<RadioGroup.Item
						id="one-way"
						value="one-way"
						class="flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-400 transition-colors data-[state=checked]:border-accent-blue"
					>
						{#snippet children({ checked })}
							{#if checked}
								<div class="h-2.5 w-2.5 rounded-full bg-accent-blue"></div>
							{/if}
						{/snippet}
					</RadioGroup.Item>
					<Label.Root
						for="one-way"
						class="cursor-pointer text-base text-black data-[state=checked]:text-accent-blue"
					>
						В одну сторону
					</Label.Root>
				</div>

				<div class="flex cursor-pointer items-center gap-2.5">
					<RadioGroup.Item
						id="round-trip"
						value="round-trip"
						class="flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-400 transition-colors data-[state=checked]:border-accent-blue"
					>
						{#snippet children({ checked })}
							{#if checked}
								<div class="h-2.5 w-2.5 rounded-full bg-accent-blue"></div>
							{/if}
						{/snippet}
					</RadioGroup.Item>
					<Label.Root for="round-trip" class="cursor-pointer text-base text-black">
						Туда и обратно
					</Label.Root>
				</div>

				<div class="flex cursor-pointer items-center gap-2.5">
					<RadioGroup.Item
						id="direct-only"
						value="direct-only"
						class="flex h-5 w-5 items-center justify-center rounded-full border-2 border-gray-400 transition-colors data-[state=checked]:border-accent-blue"
					>
						{#snippet children({ checked })}
							{#if checked}
								<div class="h-2.5 w-2.5 rounded-full bg-accent-blue"></div>
							{/if}
						{/snippet}
					</RadioGroup.Item>
					<Label.Root for="direct-only" class="cursor-pointer text-base text-black">
						Только прямые рейсы
					</Label.Root>
				</div>
			</RadioGroup.Root>

			<!-- Color Legend -->
			<div class="hidden desktop:flex desktop:flex-col desktop:gap-[15px]">
				<div class="flex items-center gap-[18px]">
					<div class="size-[13px] rounded-full bg-(--ticket-cheap)"></div>
					<span>Самые выгодные</span>
				</div>

				<div class="flex items-center gap-[18px]">
					<div class="size-[13px] rounded-full bg-(--ticket-fastest)"></div>
					<span>Самые быстрые</span>
				</div>

				<div class="flex items-center gap-[18px]">
					<div class="size-[13px] rounded-full bg-(--ticket-expensive)"></div>
					<span>Пиковые цены</span>
				</div>
			</div>
		</div>
	</div>

	<div class="grid max-w-full grid-cols-1 overflow-x-auto tablet:block tablet:overflow-x-auto">
		<!-- Second Column: Calendar Grid -->
		<div class="flex flex-col gap-[9px]">
			<!-- Week Day Headers -->
			<div class="flex gap-[9px]">
				{#each weekDays as day}
					<div
						class={cn(
							'flex h-[54px] w-[75px] items-center justify-center rounded-2xl bg-[#F7F8FA] tablet:w-32',
							skeleton && 'animate-pulse bg-white'
						)}
					>
						<span class="text-lg font-medium text-gray-500">{day}</span>
					</div>
				{/each}
			</div>

			<!-- Calendar Rows -->
			{#each { length: 5 } as _, weekIndex}
				<div class={cn('flex gap-[9px]', skeleton && '[&>div]:animate-pulse [&>div]:bg-white')}>
					{#each { length: 7 } as _, dayIndex}
						{@const cellIndex = weekIndex * 7 + dayIndex}
						{@const dayData = calendarGrid()[cellIndex]}

						<div
							class={cn(
								'relative h-[68px] w-[75px] rounded-2xl bg-white/50 px-[15px] py-2.5 text-black tablet:w-32',
								dayData?.category === 'cheap' && 'bg-(--ticket-cheap) text-white',
								dayData?.category === 'fastest' && 'bg-(--ticket-fastest) text-white',
								dayData?.category === 'expensive' && 'bg-(--ticket-expensive) text-white',
								skeleton && '*:invisible'
							)}
						>
							{#if dayData?.day}
								<div class="text-base font-medium">
									{dayData.day}
								</div>
								{#if dayData.price}
									<div class="mt-1.5 text-[15px] font-medium" id="day-price">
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
	<!-- Color Legend Tablet and Mobile -->
	<div
		class={cn(
			'flex w-full flex-col gap-[15px] rounded-2xl bg-white p-6.25 tablet:flex-row tablet:items-center tablet:justify-between desktop:hidden',
			skeleton && 'animate-pulse bg-white *:invisible'
		)}
	>
		<div class="flex items-center gap-[18px]">
			<div class="size-[13px] rounded-full bg-(--ticket-cheap)"></div>
			<span>Самые выгодные</span>
		</div>

		<div class="flex items-center gap-[18px]">
			<div class="size-[13px] rounded-full bg-(--ticket-fastest)"></div>
			<span>Самые быстрые</span>
		</div>

		<div class="flex items-center gap-[18px]">
			<div class="size-[13px] rounded-full bg-(--ticket-expensive)"></div>
			<span>Пиковые цены</span>
		</div>
	</div>
</div>
