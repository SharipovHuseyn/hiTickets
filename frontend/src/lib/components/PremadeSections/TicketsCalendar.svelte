<script lang="ts">
	import type { Snippet } from 'svelte';
	import * as Section from '$lib/components/Section';
	import TicketsPriceCalendar from '../TicketsPriceCalendar.svelte';

	interface Props {
        title: string;
		prices?: any[];
        subtitle?: string;
	}

	let { prices, title, subtitle }: Props = $props();

	let currentMonthName = $state<string>(
		new Date().toLocaleString('ru-RU', { month: 'long', year: 'numeric' })
	);
	$inspect(currentMonthName);
	let filterType = $state<'one-way' | 'round-trip' | 'direct-only'>('one-way');

	function onNextMonth() {
		// Логика для перехода к следующему месяцу
		// устанавливаем в качестве заголовка следующий месяц
		const [month, year] = currentMonthName.split(' ');
		const date = new Date(`${month} 1, ${year}`);
		date.setMonth(date.getMonth() + 1);
		currentMonthName = date.toLocaleString('ru-RU', { month: 'long', year: 'numeric' });
	}
</script>

<Section.Root>
	<Section.TitleGroup
		classContainer="desktop:mb-7.5 mx-auto mb-6.25"
		{title}
        {subtitle}
	/>
	<TicketsPriceCalendar monthName={currentMonthName} {prices} {onNextMonth} bind:filterType>
</Section.Root>
