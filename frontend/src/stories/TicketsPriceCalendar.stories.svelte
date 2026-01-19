<script module>
	import TicketsPriceCalendar from '../lib/components/TicketsPriceCalendar.svelte';
	import type { DayPrice } from '$lib/types/tickets-calendar';

	// Sample data based on the image
	const samplePrices: DayPrice[] = [
		{ day: 5, price: 23557, category: 'normal' },
		{ day: 6, price: 23557, category: 'normal' },
		{ day: 7, price: 23557, category: 'normal' },
		{ day: 8, price: 23557, category: 'normal' },
		{ day: 9, price: 23557, category: 'fastest' },
		{ day: 10, price: 23557, category: 'fastest' },
		{ day: 11, price: 23557, category: 'normal' },
		{ day: 12, price: 23557, category: 'normal' },
		{ day: 13, price: 23557, category: 'normal' },
		{ day: 14, price: 23557, category: 'normal' },
		{ day: 15, price: 23557, category: 'normal' },
		{ day: 16, price: 23557, category: 'normal' },
		{ day: 17, price: 23557, category: 'normal' },
		{ day: 18, price: 23557, category: 'normal' },
		{ day: 19, price: 23557, category: 'normal' },
		{ day: 20, price: 23557, category: 'cheap' },
		{ day: 21, price: 23557, category: 'cheap' },
		{ day: 22, price: 23557, category: 'normal' },
		{ day: 23, price: 23557, category: 'normal' },
		{ day: 24, price: 23557, category: 'normal' },
		{ day: 25, price: 232557, category: 'expensive' },
		{ day: 26, price: 23557, category: 'normal' },
		{ day: 27, price: 23557, category: 'normal' },
		{ day: 28, price: 23557, category: 'cheap' },
		{ day: 29, price: 23557, category: 'cheap' },
		{ day: 30, price: 23557, category: 'cheap' },
		{ day: 31, price: 23557, category: 'normal' }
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
			prices={samplePrices}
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
	<div class="min-h-screen bg-[var(--gray-bg)] p-8">
		<TicketsPriceCalendar monthName="Сентябрь 2025" prices={[]} />
	</div>
</Story>

<Story name="All Cheap Prices">
	{@const allCheap = Array.from({ length: 30 }, (_, i) => ({
		day: i + 1,
		price: 20000 + Math.random() * 5000,
		category: 'cheap' as const
	}))}

	<div class="min-h-screen bg-[var(--gray-bg)] p-8">
		<TicketsPriceCalendar monthName="Октябрь 2025" prices={allCheap} />
	</div>
</Story>

