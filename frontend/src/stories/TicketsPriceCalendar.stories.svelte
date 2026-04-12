<script module>
	import TicketsPriceCalendar from '../lib/components/TicketsPriceCalendar.svelte';
	import type { DayPrice } from '$lib/types/tickets-calendar';

	// Sample data - используем полный формат CalendarPrice + category
	const samplePrices: DayPrice[] = [
		{
			date: '2025-08-05',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-06',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-07',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-08',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-09',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			duration: 120,
			category: 'fastest'
		},
		{
			date: '2025-08-10',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			duration: 120,
			category: 'fastest'
		},
		{
			date: '2025-08-11',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-12',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-13',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-14',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-15',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-16',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-17',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-18',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-19',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-20',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'cheap'
		},
		{
			date: '2025-08-21',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'cheap'
		},
		{
			date: '2025-08-22',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-23',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-24',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-25',
			price: 232557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'expensive'
		},
		{
			date: '2025-08-26',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-27',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		},
		{
			date: '2025-08-28',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'cheap'
		},
		{
			date: '2025-08-29',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'cheap'
		},
		{
			date: '2025-08-30',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'cheap'
		},
		{
			date: '2025-08-31',
			price: 23557,
			currency: 'RUB',
			origin: 'MOW',
			destination: 'LED',
			transfers: 0,
			tripClass: 0,
			returnDate: null,
			actual: true,
			fetchedAt: '2025-08-01T00:00:00Z',
			category: 'normal'
		}
	];

	export const meta = {
		title: 'Components/TicketsPriceCalendar',
		component: TicketsPriceCalendar,
		tags: ['autodocs'],
		argTypes: {
			monthName: {
				control: 'text',
				description: 'Название месяца для отображения'
			},
			filterType: {
				control: 'radio',
				options: ['one-way', 'round-trip', 'direct-only'],
				description: 'Тип фильтра билетов'
			}
		}
	};
</script>

<script lang="ts">
	import { Story } from '@storybook/addon-svelte-csf';

	let filterType = $state<'one-way' | 'round-trip' | 'direct-only'>('one-way');

	const handleNextMonth = () => {
		console.log('Next month clicked');
	};
</script>

<Story name="Default">
	<div class="min-h-screen bg-[var(--gray-bg)] p-8">
		<h1 class="mb-8 text-3xl font-bold">Календарь цен на билеты</h1>

		<TicketsPriceCalendar
			monthName="Август 2025"
			flightsData={{
				data: samplePrices,
				stats: {
					minPrice: 18500,
					avgPrice: 26750,
					maxPrice: 42000,
					daysWithPrices: samplePrices.length,
					groupBy: 'departure_at'
				},
				meta: { origin: 'MOW', detectedOrigin: true, locale: 'ru', currency: 'RUB', limit: 31 }
			}}
			onNextMonth={handleNextMonth}
			bind:filterType
		/>

		<div class="mt-8 rounded-lg bg-white p-4">
			<h2 class="mb-2 text-xl font-semibold">Current Filter:</h2>
			<p class="text-lg">{filterType}</p>
		</div>
	</div>
</Story>

<Story name="Empty Calendar">
	<div class="min-h-screen bg-gray-bg p-8">
		<TicketsPriceCalendar
			monthName="Сентябрь 2025"
			flightsData={{
				data: [],
				stats: { minPrice: null, avgPrice: null, maxPrice: null, daysWithPrices: 0, groupBy: '' },
				meta: { origin: '', detectedOrigin: false, locale: 'ru', currency: 'RUB', limit: 0 }
			}}
		/>
	</div>
</Story>

<Story name="All Cheap Prices">
	{@const allCheap: DayPrice[] = Array.from({ length: 30 }, (_, i) => ({
		date: `2025-10-${String(i + 1).padStart(2, '0')}`,
		price: 20000 + Math.random() * 5000,
		currency: 'RUB',
		origin: 'MOW',
		destination: 'LED',
		transfers: 0,
		tripClass: 0 as const,
		returnDate: null,
		actual: true,
		fetchedAt: '2025-10-01T00:00:00Z',
		category: 'cheap' as const
	}))}

	<div class="min-h-screen bg-[var(--gray-bg)] p-8">
		<TicketsPriceCalendar
			monthName="Октябрь 2025"
			flightsData={{
				data: allCheap,
				stats: {
					minPrice: 20000,
					avgPrice: 22500,
					maxPrice: 25000,
					daysWithPrices: allCheap.length,
					groupBy: 'departure_at'
				},
				meta: { origin: 'MOW', detectedOrigin: true, locale: 'ru', currency: 'RUB', limit: 30 }
			}}
		/>
	</div>
</Story>
