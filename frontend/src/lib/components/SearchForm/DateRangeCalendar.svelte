<script lang="ts">
	import { RangeCalendar } from 'bits-ui';
	import type { DateRange } from 'bits-ui';
	import { today, getLocalTimeZone } from '@internationalized/date';
	import { cn } from '$lib/utils';
	import { browser } from '$app/environment';
	import IconExactDates from '$lib/components/icons/IconExactDates.svelte';
	import IconFlexibleDates from '$lib/components/icons/IconFlexibleDates.svelte';

	interface DateRangeCalendarProps {
		value: DateRange | undefined;
		onValueChange: (value: DateRange | undefined) => void;
		onNoReturnClick?: () => void;
		class?: string;
	}

	let {
		value = $bindable(),
		onValueChange,
		onNoReturnClick,
		class: className = ''
	}: DateRangeCalendarProps = $props();

	const minValue = browser ? today(getLocalTimeZone()) : undefined;

	// Режим выбора: точная дата или гибкие даты
	let dateMode = $state<'exact' | 'flexible'>('exact');

	function handleValueChange(newValue: DateRange | undefined) {
		onValueChange(newValue);
	}

	function handleNoReturn() {
		onNoReturnClick?.();
	}
</script>

{#if browser}
	<div
		class={cn(
			'py-3.75 mt-1 w-[564px] rounded-sm bg-white px-5 shadow-[0px_8px_24px_0px_rgba(149,157,165,0.2)]',
			className
		)}
	>
		<RangeCalendar.Root
			bind:value
			{minValue}
			locale="ru"
			weekStartsOn={1}
			fixedWeeks={true}
			numberOfMonths={2}
			{onValueChange}
		>
			{#snippet children({ months, weekdays })}
				<!-- Header с кнопками режима и "Без обратного билета" -->
				<div class="mb-5 flex items-center justify-between">
					<div class="p-1.25 flex items-center gap-1 rounded-sm bg-gray-100">
						<button
							type="button"
							onclick={() => (dateMode = 'exact')}
							class={cn(
								'flex items-center gap-2 rounded-sm px-3 py-1.5 text-sm font-normal transition-colors',
								dateMode === 'exact'
									? 'bg-white text-black shadow-sm'
									: 'text-gray-500 hover:text-black'
							)}
						>
							<IconExactDates class="shrink-0" />
							Точная дата
						</button>
						<button
							type="button"
							onclick={() => (dateMode = 'flexible')}
							class={cn(
								'flex items-center gap-2 rounded-sm px-3 py-1.5 text-sm font-normal transition-colors',
								dateMode === 'flexible'
									? 'bg-white text-black shadow-sm'
									: 'text-gray-500 hover:text-black'
							)}
						>
							<IconFlexibleDates class="shrink-0" />
							Гибкие даты
						</button>
					</div>

					<button
						type="button"
						onclick={handleNoReturn}
						class="text-accent-blue hover:text-hover-blue text-sm font-normal transition-colors"
					>
						Без обратного билета
					</button>
				</div>

				<!-- Навигация по месяцам -->
				<RangeCalendar.Header class="mb-4 flex items-center justify-between">
					<RangeCalendar.PrevButton
						class="hover:bg-gray-bg/80 bg-gray-bg flex size-8 items-center justify-center rounded-sm text-gray-500 transition-all"
					>
						<svg
							width="6"
							height="10"
							viewBox="0 0 6 10"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								d="M5 1L1 5L5 9"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					</RangeCalendar.PrevButton>

					<RangeCalendar.Heading class="text-base font-medium text-black" />

					<RangeCalendar.NextButton
						class="hover:bg-gray-bg/80 bg-gray-bg flex size-8 items-center justify-center rounded-sm text-gray-500 transition-all"
					>
						<svg
							width="6"
							height="10"
							viewBox="0 0 6 10"
							fill="none"
							xmlns="http://www.w3.org/2000/svg"
						>
							<path
								d="M1 9L5 5L1 1"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					</RangeCalendar.NextButton>
				</RangeCalendar.Header>

				<!-- Календари (два месяца) -->
				<div class="flex gap-6">
					{#each months as month, i (i)}
						<RangeCalendar.Grid>
							<RangeCalendar.GridHead>
								<RangeCalendar.GridRow class="mb-2 flex w-full">
									{#each weekdays as day}
										<RangeCalendar.HeadCell
											class="size-9 text-center text-xs font-normal text-gray-500"
										>
											{day.slice(0, 2)}
										</RangeCalendar.HeadCell>
									{/each}
								</RangeCalendar.GridRow>
							</RangeCalendar.GridHead>

							<RangeCalendar.GridBody>
								{#each month.weeks as weekDates}
									<RangeCalendar.GridRow class="flex w-full">
										{#each weekDates as date}
											<RangeCalendar.Cell
												{date}
												month={month.value}
												class="size-9 text-center text-sm"
											>
												<RangeCalendar.Day
													class={cn(
														'relative flex size-9 items-center justify-center rounded-sm font-normal text-black transition-colors',
														'hover:bg-gray-100',
														'data-disabled:pointer-events-none data-disabled:text-gray-300',
														'data-outside-month:pointer-events-none data-outside-month:text-gray-300',
														'data-unavailable:pointer-events-none data-unavailable:text-gray-300 data-unavailable:line-through',
														'data-selected:bg-[#E8F4FF] data-selected:font-medium',
														'data-highlighted:bg-[#E8F4FF]',
														'data-selection-start:bg-accent-blue data-selection-start:font-semibold data-selection-start:text-white',
														'data-selection-end:bg-accent-blue data-selection-end:font-semibold data-selection-end:text-white',
														'data-today:ring-accent-blue data-today:ring-1 data-today:ring-inset'
													)}
												>
													{date.day}
												</RangeCalendar.Day>
											</RangeCalendar.Cell>
										{/each}
									</RangeCalendar.GridRow>
								{/each}
							</RangeCalendar.GridBody>
						</RangeCalendar.Grid>
					{/each}
				</div>
			{/snippet}
		</RangeCalendar.Root>
	</div>
{/if}
