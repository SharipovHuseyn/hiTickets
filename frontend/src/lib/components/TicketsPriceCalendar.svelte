<script lang="ts">
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import * as Calendar from '$lib/components/Calendar';
	import type {
		CalendarPrices,
		DayPrice,
		FilterType
	} from '$lib/types/tickets-calendar';
	import { cn } from '$lib/utils';
	import { getCalendarDays } from '$lib/utils/calendar';
	import { Label, RadioGroup } from 'bits-ui';

	type FlightTag = 'cheapest' | 'fastest' | 'expensive';

	interface Props {
		/** Month name to display (e.g., "Август 2025") */
		monthName: string;
		/** Array of price data for each day */
		flightsData?: CalendarPrices;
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
		flightsData = [],
		onNextMonth = () => {},
		onPrevMonth = () => {},
		filterType = $bindable<FilterType>('one-way'),
		skeleton = false
	}: Props = $props();

	$inspect('[PROPS] TicketsPriceCalendar received props:', {
		monthName,
		flightsData,
		onNextMonth,
		onPrevMonth,
		filterType,
		skeleton
	});
	const ticketDate = $derived(
		flightsData.data.length > 0 ? flightsData.data[0].date : new Date().toISOString()
	);
	const days = $derived(getCalendarDays(ticketDate));

	const minDuration = $derived(Math.min(...flightsData?.data?.map((f) => f.duration).filter((d): d is number => d !== undefined) ?? [Infinity]));
	
	const flightsByDate = $derived.by(() => {
		const map = new Map<string, DayPrice & { tag: FlightTag | undefined }>();
		flightsData.data.forEach((f) => {
			let tag: FlightTag | undefined;
			if (f.price === flightsData.stats.minPrice) {
				tag = 'cheapest';
			} else if (f.duration === minDuration) {
				tag = 'fastest';
			} else if (f.price === flightsData.stats.maxPrice) {
				tag = 'expensive';
			} else {
				tag = undefined;
			}
			map.set(f.date, { ...f, tag });
		});
		return map;
	});
</script>

<div class="grid-rows-auto grid gap-[9px] desktop:grid-cols-[241px_1fr] desktop:grid-rows-1">
	<!-- First Column: Month Controls and Filters -->
	<div class="grid grid-rows-[54px_1fr] gap-[9px] desktop:h-full">
		<!-- Month Header -->
		<div
			class={cn(
				'flex items-center justify-between rounded-2xl bg-white px-2',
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
				'grid grid-cols-1 place-content-between rounded-2xl bg-white p-6.25 desktop:px-[25px]',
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

	<!-- Second Column: Calendar Grid -->
	<div
		class="grid w-full grid-cols-1 place-items-center overflow-x-auto tablet:block tablet:overflow-x-auto"
	>
		<div class="grid grid-cols-1 gap-[9px]">
			<!-- Week Day Headers -->
			<Calendar.WeekDays {skeleton} locale={'ru'} />

			<!-- Calendar Cells -->
			<div
				class={cn(
					'grid grid-cols-7 gap-[9px]',
					skeleton && '[&>div]:animate-pulse [&>div]:bg-white'
				)}
			>
				{#each days as day}
					{@const flight = flightsByDate.get(day.dateString)}
					<Calendar.DayCell
						dayNumber={day.dayOfMonth}
						price={flight?.price}
						tag={flight?.tag}
						{skeleton}
					/>
				{/each}
			</div>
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

<!-- 

			{#each { length: 5 } as _, weekIndex}
				<div class={cn('flex gap-[9px]', skeleton && '[&>div]:animate-pulse [&>div]:bg-white')}>
					{#each { length: 7 } as _, dayIndex}
						{@const cellIndex = weekIndex * 7 + dayIndex}
						{@const dayData = calendarGrid()[cellIndex]}
						{@const day = dayData ? new Date(dayData.date).getDate() : null}

						<Calendar.DayCell
							dayNumber={day!}
							price={dayData?.price || 0}
							ticketCategory={dayData}
							ticketCategory={dayD}
							{skeleton}
						/>
					{/each}
				</div>
			{/each}

-->
