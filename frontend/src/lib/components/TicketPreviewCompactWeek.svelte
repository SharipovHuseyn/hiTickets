<script lang="ts">
	import type { AggregatedFlight } from '$lib/server/cms/city-page-types';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import { cn } from '$lib/utils';
	import IconArrowTailBlue from './icons/IconArrowTailBlue.svelte';

	interface Props {
		variant?: 'bordered' | 'default';
		flight: AggregatedFlight;
	}

	let { variant = 'default', flight }: Props = $props();

	const airlineCode = $derived(flight.airline?.iataCode || '');
	const airlineName = $derived(flight.airline?.name || airlineCode || 'Авиакомпания');
	const imgUrl = $derived(airlineCode ? getAirlineLogoUrl(airlineCode) : '');
	const originCode = $derived(flight.origin.iataCode);
	const destinationCode = $derived(flight.destination.iataCode);
	const departTime = $derived(flight.departTime || originCode);
	const arrivalTime = $derived(flight.arrivalTime || destinationCode);
	const originCity = $derived(flight.origin.name || flight.origin.iataCode);
	const destinationCity = $derived(flight.destination.name || flight.destination.iataCode);
	const originAirport = $derived(flight.originAirport?.name || flight.originAirport?.iataCode || '—');
	const destinationAirport = $derived(
		flight.destinationAirport?.name || flight.destinationAirport?.iataCode || '—'
	);
	const bookingUrl = $derived(flight.link || '#');
	const formattedPrice = $derived(flight.price.toLocaleString('ru-RU'));
	const bookingAriaLabel = $derived(
		`Найти билеты: ${originCity} (${originCode}) — ${destinationCity} (${destinationCode}), ${formattedPrice} ${flight.currency}`
	);
	const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
	const selectedDays = $derived(new Set((flight.days || []).map((day) => day.toLowerCase())));
</script>

<div class={cn('overflow-hidden desktop:px-[35px]')}>
	<div
		class="grid w-full grid-cols-[1.2fr_0.8fr_2.5fr_0.5fr_1fr] items-center border-b border-b-gray-100 desktop:py-[17px]"
	>
		<!-- Airline Logo and Info -->
		<div class="flex gap-5 min-w-0 mr-1">
			{#if imgUrl}
				<div class="aspect-square h-10 w-10 overflow-hidden rounded-full">
					<img src={imgUrl} alt={airlineName} class="object-fill inset-0 w-full h-full" />
				</div>
			{:else}
				<span>ЛОГО</span>
			{/if}
			<div class="grid grid-rows-2 gap-0.5 text-sm min-w-0 overflow-hidden">
				<span class="font-medium text-nowrap truncate">{airlineName}</span>
				<span class="text-[#898F9A]">{airlineCode}</span>
			</div>
		</div>

		<!-- DEPARTURE TIME - ARRIVAL TIME -->
		<div class="grid place-items-center text-29 font-medium">
			<div class="flex justify-between gap-2.5 text-[19px] font-semibold desktop:text-3xl">
				<span class="text-[20px]">{departTime}</span><IconArrowTailBlue /><span class="text-[20px]"
					>{arrivalTime}</span
				>
			</div>
		</div>

		<!-- CITY START - END -->
		<div class="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 text-xs desktop:text-sm">
			<span class="text-right">{originCity}, <span class="text-gray-500">{originAirport}</span></span>
			<IconArrowTailBlue />
			<span class="text-left">{destinationCity}, <span class="text-gray-500">{destinationAirport}</span></span>
		</div>

		<!-- WEEK DAYS -->
		<div class="flex justify-end gap-2">
			{#each weekDays as day}
				<p>{selectedDays.has(day.toLowerCase()) ? day : '-'}</p>
			{/each}
		</div>
		<!-- Кнопка "Найти билеты" -->
		<a
			href={bookingUrl}
			class="text-nowrap"
			target="_blank"
			rel="external nofollow noopener noreferrer"
			referrerpolicy="strict-origin-when-cross-origin"
			aria-label={bookingAriaLabel}
			title="Открыть предложение на сайте бронирования (в новой вкладке)"
			>Найти билеты</a
		>
	</div>
</div>
