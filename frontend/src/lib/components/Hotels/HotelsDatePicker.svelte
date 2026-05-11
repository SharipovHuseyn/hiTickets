<script lang="ts">
	import { RangeCalendar } from 'bits-ui';
	import type { DateRange } from 'bits-ui';
	import {
		today,
		getLocalTimeZone,
		CalendarDate,
		parseDate,
		type DateValue
	} from '@internationalized/date';
	import { cn } from '$lib/utils';
	import { browser } from '$app/environment';
	import { clickOutside } from '$lib/utils/clickOutside';
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';
	import IconClose from '$lib/assets/figma/icons/IconClose.svelte';

	interface Props {
		checkIn: string; // YYYY-MM-DD or ''
		checkOut: string; // YYYY-MM-DD or ''
		className?: string;
	}

	let { checkIn = $bindable(), checkOut = $bindable(), className = '' }: Props = $props();

	let open = $state(false);

	const minValue = browser ? today(getLocalTimeZone()) : undefined;

	// Convert string dates to DateRange for calendar
	const dateRange = $derived.by((): DateRange | undefined => {
		if (!checkIn && !checkOut) return undefined;
		return {
			start: checkIn ? parseDate(checkIn) : undefined,
			end: checkOut ? parseDate(checkOut) : undefined
		};
	});

	// Format date for display (e.g., "15 янв")
	function formatDisplayDate(dateStr: string): string {
		if (!dateStr) return '';
		const date = new Date(dateStr);
		const months = [
			'янв',
			'фев',
			'мар',
			'апр',
			'мая',
			'июн',
			'июл',
			'авг',
			'сен',
			'окт',
			'ноя',
			'дек'
		];
		return `${date.getDate()} ${months[date.getMonth()]}`;
	}

	function handleValueChange(value: DateRange | undefined) {
		if (value?.start) {
			checkIn = value.start.toString();
		} else {
			checkIn = '';
		}
		if (value?.end) {
			checkOut = value.end.toString();
			// Auto-close when range is complete
			if (value.start && value.end) {
				open = false;
			}
		} else {
			checkOut = '';
		}
	}

	function clearCheckIn(e: MouseEvent) {
		e.stopPropagation();
		checkIn = '';
		checkOut = ''; // Clear both when clearing check-in
	}

	function clearCheckOut(e: MouseEvent) {
		e.stopPropagation();
		checkOut = '';
	}
</script>

<div class={cn('relative', className)} use:clickOutside={() => (open = false)}>
	<!-- Input fields -->
	<div class="flex h-full w-full items-center overflow-hidden rounded-sm bg-white">
		<!-- Check-in -->
		<div
			role="button"
			tabindex="0"
			onclick={() => (open = !open)}
			onkeydown={(e) => e.key === 'Enter' && (open = !open)}
			class="relative h-full min-w-0 flex-1 cursor-pointer border-r border-gray-100 px-5 text-left transition-colors hover:bg-gray-50 focus:outline-none flex items-center justify-start"
		>
			<span class={cn('text-sm tablet:text-base', checkIn ? 'text-black' : 'text-gray-500')}>
				{checkIn ? formatDisplayDate(checkIn) : 'Заезд'}
			</span>
			{#if checkIn}
				<button
					type="button"
					onclick={clearCheckIn}
					class="absolute top-1/2 right-5 flex size-4.25 -translate-y-1/2 items-center justify-center text-accent-blue transition-colors hover:text-black"
					aria-label="Очистить дату заезда"
				>
					<IconClose class="size-full" />
				</button>
			{:else}
				<span
					class="pointer-events-none absolute top-1/2 right-5 flex size-4.75 -translate-y-1/2 items-center justify-center text-accent-blue "
				>
					<IconCalendar class="size-full" />
				</span>
			{/if}
		</div>

		<!-- Check-out -->
		<div
			role="button"
			tabindex="0"
			onclick={() => (open = !open)}
			onkeydown={(e) => e.key === 'Enter' && (open = !open)}
			class="flex items-center justify-start relative h-full min-w-0 flex-1 cursor-pointer px-5 py-5.75 text-left transition-colors hover:bg-gray-50 focus:outline-none"
		>
			<span class={cn('text-sm tablet:text-base', checkOut ? 'text-black' : 'text-gray-500')}>
				{checkOut ? formatDisplayDate(checkOut) : 'Выезд'}
			</span>
			{#if checkOut}
				<button
					type="button"
					onclick={clearCheckOut}
					class="absolute top-1/2 right-5 flex size-4.25 text-accent-blue -translate-y-1/2 items-center justify-center transition-colors hover:text-black"
					aria-label="Очистить дату выезда"
				>
					<IconClose class="size-full" />
				</button>
			{:else}
				<span
					class="pointer-events-none absolute top-1/2 right-5 flex size-4.75 -translate-y-1/2 items-center justify-center text-gray-500"
				>
					<IconCalendar class="size-full" />
				</span>
			{/if}
		</div>
	</div>

	<!-- Calendar dropdown -->
	{#if open && browser}
		<div
			class="absolute top-full left-0 z-50 mt-1 w-[564px] rounded-sm bg-white px-5 py-3.75 shadow-[0px_8px_24px_0px_rgba(149,157,165,0.2)]"
		>
			<RangeCalendar.Root
				value={dateRange}
				{minValue}
				locale="ru"
				weekStartsOn={1}
				fixedWeeks={true}
				numberOfMonths={2}
				onValueChange={handleValueChange}
			>
				{#snippet children({ months, weekdays })}
					<!-- Header -->
					<div class="mb-5 flex items-center justify-between">
						<span class="text-base font-medium text-black">Выберите даты</span>
					</div>

					<!-- Month navigation -->
					<RangeCalendar.Header class="mb-4 flex items-center justify-between">
						<RangeCalendar.PrevButton
							class="flex size-8 items-center justify-center rounded-sm bg-gray-bg text-gray-500 transition-all hover:bg-gray-bg/80"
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
							class="flex size-8 items-center justify-center rounded-sm bg-gray-bg text-gray-500 transition-all hover:bg-gray-bg/80"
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

					<!-- Calendars (two months) -->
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
															'data-today:ring-1 data-today:ring-accent-blue data-today:ring-inset'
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
</div>
