<script lang="ts">
	import { browser } from '$app/environment';
	import { fetchCalendarPrices } from '$lib/api/calendar-client';
	import type { CalendarResponse } from '$lib/api/calendar-client';
	import * as Section from '$lib/components/Section';
	import type { CmsLocale } from '$lib/server/cms/locale-types';
	import type { DayPrice, FilterType, CalendarStats } from '$lib/types/tickets-calendar';
	import { buildCalendarFetchParams } from './tickets-calendar-request';
	import TicketsPriceCalendar from '../TicketsPriceCalendar.svelte';

	interface CalendarPrices {
		data: DayPrice[];
		meta: any;
		stats: CalendarStats;
	}

	interface Props {
		title: string;
		subtitle?: string;
		sectionId?: string;
		origin?: string;
		destination?: string;
		currency?: string;
		locale?: CmsLocale;
		flightsData?: CalendarPrices;
	}

	let {
		title,
		subtitle,
		sectionId,
		origin,
		destination,
		currency,
		locale,
		flightsData
	}: Props = $props();

	// Состояние компонента - используем начальные данные для SSR
	let loadPrices = $state<CalendarPrices | undefined>(flightsData);
	let prices = $derived<CalendarPrices | undefined>(loadPrices);
	let loading = $state<boolean>(false);
	let error = $state<string | null>(null);
	let filterType = $state<FilterType>('one-way');
	let prevDestination = $state(destination);

	$effect(() => {
		if (destination && destination !== prevDestination) {
			loadPrices = flightsData;
			currentDate = getInitialDate();
			prevDestination = destination; // Обновляем предыдущий пункт назначения
		}
	});

	// Текущий месяц для отображения
	function getInitialDate(): Date {
		if (prices?.data?.[0]?.date) {
			const [year, month] = prices.data[0].date.split('-');
			return new Date(+year, +month - 1, 1);
		}
		return new Date();
	}
	let currentDate = $state(getInitialDate());
	let currentMonthName = $derived(
		currentDate.toLocaleString('ru-RU', { month: 'long', year: 'numeric' }).replace('г.', '').trim()
	);
	function toCalendarPrices(apiResponse: CalendarResponse | undefined): CalendarPrices | undefined {
		if (!apiResponse) {
			return undefined;
		}

		const data = (apiResponse.data ?? []) as DayPrice[];

		return {
			data,
			meta: apiResponse.meta,
			stats: {
				minPrice: apiResponse.stats?.minPrice ?? null,
				maxPrice: apiResponse.stats?.maxPrice ?? null,
				avgPrice: apiResponse.stats?.avgPrice ?? null,
				daysWithPrices: data.length,
				groupBy: 'departure_at'
			}
		};
	}

	// Загрузка данных при изменении параметров
	async function loadCalendarData(): Promise<CalendarResponse | undefined> {
		if (!browser || !origin || !destination) return;

		loading = true;
		error = null;
		let apiResponse;
		try {
			apiResponse = await fetchCalendarPrices(
				buildCalendarFetchParams({
					origin,
					destination,
					currentDate,
					filterType,
					currency,
					locale
				})
			);

			console.debug('[LOAD NEXT MONTH] Results data:', apiResponse);
		} catch (err) {
			console.error('[TicketsCalendar] Error loading data:', err);
			error = err instanceof Error ? err.message : 'Ошибка загрузки данных';
			apiResponse = undefined;
		} finally {
			loading = false;
		}
		return apiResponse;
	}

	// Переход к следующему месяцу
	async function onNextMonth() {
		const nextDate = new Date(currentDate);
		nextDate.setMonth(nextDate.getMonth() + 1);
		currentDate = nextDate;
		loadPrices = toCalendarPrices(await loadCalendarData());
	}

	// Переход к предыдущему месяцу
	async function onPrevMonth() {
		const prevDate = new Date(currentDate);
		prevDate.setMonth(prevDate.getMonth() - 1);
		currentDate = prevDate;
		loadPrices = toCalendarPrices(await loadCalendarData());
	}
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	{#if error}
		<div class="rounded-default bg-red-50 px-4 py-3 text-red-700">
			<p class="font-medium">Ошибка загрузки данных</p>
			<p class="text-sm">{error}</p>
		</div>
	{:else}
		<TicketsPriceCalendar
			monthName={currentMonthName}
			flightsData={prices}
			{onNextMonth}
			{onPrevMonth}
			bind:filterType
			skeleton={loading}
		/>
	{/if}
</Section.Root>
