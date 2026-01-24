<script lang="ts">
	import { browser } from '$app/environment';
	import { fetchCalendarPrices } from '$lib/api/calendar-client';
	import * as Section from '$lib/components/Section';
	import type { DayPrice, FilterType } from '$lib/types/tickets-calendar';
	import TicketsPriceCalendar from '../TicketsPriceCalendar.svelte';

	interface Props {
		title: string;
		subtitle?: string;
		sectionId?: string;
		origin?: string;
		destination?: string;
		currency?: string;
		locale?: 'ru' | 'en';
		/** Initial prices for SSR (loaded in +page.server.ts) */
		initialPrices?: DayPrice[];
		/** Initial month in YYYY-MM format */
		initialMonth?: string;
	}

	let {
		title,
		subtitle,
		sectionId,
		origin,
		destination,
		currency,
		locale,
		initialPrices = [],
		initialMonth
	}: Props = $props();

	// Состояние компонента - используем начальные данные для SSR
	let prices = $state<DayPrice[]>(initialPrices);
	let loading = $state<boolean>(false);
	let error = $state<string | null>(null);
	let filterType = $state<FilterType>('one-way');

	// Флаг для отслеживания первого рендера
	let isInitialRender = $state(true);

	// Текущий месяц для отображения
	function getInitialDate(): Date {
		if (initialMonth) {
			const [year, month] = initialMonth.split('-').map(Number);
			return new Date(year, month - 1, 1);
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
		if (isInitialRender && initialPrices.length > 0 && !forceRefresh) {
			isInitialRender = false;
			return;
		}
		isInitialRender = false;

		loading = true;
		error = null;

		try {
			const result = await fetchCalendarPrices({
				origin,
				destination,
				month: currentMonth,
				filterType,
				currency,
				locale
			});

			prices = result.prices;
		} catch (err) {
			console.error('[TicketsCalendar] Error loading data:', err);
			error = err instanceof Error ? err.message : 'Ошибка загрузки данных';
			prices = [];
		} finally {
			loading = false;
		}
	}

	// Загрузка при монтировании и изменении зависимостей
	$effect(() => {
		if (origin && destination) {
			void loadCalendarData();
		}
	});

	// Переход к следующему месяцу
	async function onNextMonth() {
		const nextDate = new Date(currentDate);
		nextDate.setMonth(nextDate.getMonth() + 1);
		currentDate = nextDate;
		await loadCalendarData(true);
	}

	// Переход к предыдущему месяцу
	async function onPrevMonth() {
		const prevDate = new Date(currentDate);
		prevDate.setMonth(prevDate.getMonth() - 1);
		currentDate = prevDate;
		await loadCalendarData(true);
	}
</script>

<Section.Root id={sectionId}>
	<Section.TitleGroup {title} {subtitle} />
	{#if loading}
		<div class="py-10 text-center text-gray-500">Загрузка календаря цен...</div>
	{:else if error}
		<div class="rounded-default bg-red-50 px-4 py-3 text-red-700">
			<p class="font-medium">Ошибка загрузки данных</p>
			<p class="text-sm">{error}</p>
		</div>
	{:else if !origin || !destination}
		<div class="py-10 text-center text-gray-500">
			Укажите маршрут для отображения календаря цен
		</div>
	{:else}
		<TicketsPriceCalendar
			monthName={currentMonthName}
			{prices}
			{onNextMonth}
			onPrevMonth={onPrevMonth}
			bind:filterType
		/>
	{/if}
</Section.Root>
