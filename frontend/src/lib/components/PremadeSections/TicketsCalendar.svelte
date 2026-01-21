<script lang="ts">
	import * as Section from '$lib/components/Section';
	import TicketsPriceCalendar from '../TicketsPriceCalendar.svelte';

	interface Props {
		title: string;
		prices?: any[];
		subtitle?: string;
	}

	let { prices, title, subtitle }: Props = $props();

	let currentMonthName = $state<string>(
		new Date().toLocaleString('ru-RU', { month: 'long', year: 'numeric' }).replace('г.', '')
	);
	$inspect(currentMonthName);
	let filterType = $state<'one-way' | 'round-trip' | 'direct-only'>('one-way');

	function onNextMonth() {
		// Логика для перехода к следующему месяцу
		// устанавливаем в качестве заголовка следующий месяц
		const [month, year] = currentMonthName.split(' ');
		console.log('month, year', month, year, `${month} 1, ${year}`);
		const date = new Date(Number(year), Number(month), 1);
		console.log('date', date);
		date.setMonth(date.getMonth() + 1);
		currentMonthName = date.toLocaleString('ru-RU', { month: 'long', year: 'numeric' }).replace('г.', '');
	}
</script>

<Section.Root>
	<Section.TitleGroup {title} {subtitle} />
	<TicketsPriceCalendar monthName={currentMonthName} {prices} {onNextMonth} bind:filterType />
</Section.Root>
