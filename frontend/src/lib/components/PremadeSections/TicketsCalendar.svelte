<script lang="ts">
	import { browser } from '$app/environment';
	import { fetchCalendarPrices } from '$lib/api/calendar-client';
	import * as Section from '$lib/components/Section';
	import type { DayPrice, FilterType, CalendarStats } from '$lib/types/tickets-calendar';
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
		locale?: 'ru' | 'en';
		/** Calendar data from SSR (loaded in +page.server.ts) */
		calendarPrices?: CalendarPrices | undefined;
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
		calendarPrices,
		flightsData
	}: Props = $props();

	// Состояние компонента - используем начальные данные для SSR
	let prices = $state<CalendarPrices | undefined>(flightsData);
	let loading = $state<boolean>(false);
	let error = $state<string | null>(null);
	let filterType = $state<FilterType>('one-way');
	$inspect('[PROPS] Prices state initialized with:', prices);
	// Флаг для отслеживания первого рендера
	let isInitialRender = $state(true);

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
	let currentMonth = $derived.by(() => {
		const year = currentDate.getFullYear();
		const month = String(currentDate.getMonth() + 1).padStart(2, '0');
		return `${year}-${month}`;
	});

	// Загрузка данных при изменении параметров
	async function loadCalendarData(forceRefresh = false) {
		if (!browser || !origin || !destination) return;

		// Пропускаем первый запрос если есть SSR данные
		if (
			isInitialRender &&
			calendarPrices?.data &&
			calendarPrices.data.length > 0 &&
			!forceRefresh
		) {
			isInitialRender = false;
			return;
		}
		isInitialRender = false;

		loading = true;
		error = null;
		let apiResponse;
		try {
			apiResponse = await fetchCalendarPrices({
				origin,
				destination,
				month: currentMonth,
				filterType,
				currency,
				locale
			});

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
		prices = await loadCalendarData(true);
	}

	// Переход к предыдущему месяцу
	async function onPrevMonth() {
		const prevDate = new Date(currentDate);
		prevDate.setMonth(prevDate.getMonth() - 1);
		currentDate = prevDate;
		prices = await loadCalendarData(true);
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
			flightsData={prices?.data}
			{onNextMonth}
			{onPrevMonth}
			bind:filterType
			skeleton={loading}
		/>
	{/if}
</Section.Root>
