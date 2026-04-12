<script lang="ts">
	import { browser } from '$app/environment';
	import { fetchCalendarPrices } from '$lib/api/calendar-client';
	import { SvelteDate } from 'svelte/reactivity';
	import * as Section from '$lib/components/Section';
	import type { CmsLocale } from '$lib/server/cms/locale-types';
	import type { DayPrice, FilterType, CalendarStats } from '$lib/types/tickets-calendar';
	import type { CalendarResponse } from '$lib/api/calendar-client';
	import TicketsPriceCalendar from '../TicketsPriceCalendar.svelte';

	interface CalendarPrices {
		data: DayPrice[];
		meta: any;
		stats: CalendarStats;
	}

	function normalizeCalendarPrices(response?: CalendarResponse): CalendarPrices | undefined {
		if (!response) {
			return undefined;
		}

		return {
			data: (response.data ?? []) as DayPrice[],
			meta: response.meta ?? {},
			stats: {
				minPrice: response.stats?.minPrice ?? null,
				maxPrice: response.stats?.maxPrice ?? null,
				avgPrice: response.stats?.avgPrice ?? null,
				daysWithPrices: response.data?.length ?? 0,
				groupBy: 'departure_at'
			}
		};
	}

	interface Props {
		title: string;
		subtitle?: string;
		sectionId?: string;
		origin?: string;
		destination?: string;
		currency?: string;
		locale?: CmsLocale;
		/** Calendar data from SSR (loaded in +page.server.ts) */
		calendarPrices?: CalendarResponse | undefined;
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
	let loadPrices = $state<CalendarPrices | undefined>(
		flightsData ?? normalizeCalendarPrices(calendarPrices)
	);
	let prices = $derived<CalendarPrices | undefined>(loadPrices);
	let loading = $state<boolean>(false);
	let error = $state<string | null>(null);
	let filterType = $state<FilterType>('one-way');
	// Флаг для отслеживания первого рендера
	let isInitialRender = $state(true);
	let prevDestination = $state(destination);

	$effect(() => {
		if (filterType) {
			// При изменении filterType, если уже есть данные, перезагружаем их с новым фильтром
			loadCalendarData(true).then((data) => {
				if (data) {
					loadPrices = normalizeCalendarPrices(data);
				}
			});
		}
	});

	$effect(() => {
		if (destination && destination !== prevDestination) {
			loadPrices = flightsData ?? normalizeCalendarPrices(calendarPrices);
			currentDate = getInitialDate();
			isInitialRender = false;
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
			calendarPrices?.data?.length > 0 &&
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
		const nextDate = new SvelteDate(currentDate);
		nextDate.setMonth(nextDate.getMonth() + 1);
		currentDate = nextDate;
		loadPrices = normalizeCalendarPrices(await loadCalendarData(true));
	}

	// Переход к предыдущему месяцу
	async function onPrevMonth() {
		const prevDate = new SvelteDate(currentDate);
		prevDate.setMonth(prevDate.getMonth() - 1);
		currentDate = prevDate;
		loadPrices = normalizeCalendarPrices(await loadCalendarData(true));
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
