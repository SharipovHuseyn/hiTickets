<script lang="ts">
	/* eslint-disable svelte/no-navigation-without-resolve -- bookingUrl is an external URL from Travelpayouts, not an internal SvelteKit route */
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
	const originAirport = $derived(
		flight.originAirport?.name || flight.originAirport?.iataCode || '—'
	);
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

<div class={cn('overflow-hidden px-5 tablet:px-6.25 desktop:px-[35px]')}>
	<div
		class="grid w-full grid-cols-1 items-center border-b border-b-gray-100 py-5 tablet:grid-cols-[1fr_auto_1fr] tablet:py-6.25 desktop:grid-cols-[1.2fr_0.8fr_2.5fr_0.5fr_1fr] desktop:py-[17px]"
	>
		<!-- Airline Logo and Info -->
		<div class="flex min-w-0 justify-between">
			<div class="mr-1 flex gap-5">
				{#if imgUrl}
					<div class="aspect-square h-10 w-10 overflow-hidden rounded-full">
						<img src={imgUrl} alt={airlineName} class="inset-0 h-full w-full object-fill" />
					</div>
				{:else}
					<span>ЛОГО</span>
				{/if}
				<div class="flex min-w-0 flex-col gap-0.5 overflow-hidden text-sm">
					<span class="truncate font-medium text-nowrap">{airlineName}</span>
					<span class="text-[#898F9A]">{airlineCode}</span>
				</div>
			</div>

			<!-- mobile only week days -->
			<div class="grid grid-cols-5 grid-rows-2 place-content-end gap-2 text-xs tablet:hidden">
				{#each weekDays as day, i}
					<p class="size-6 text-center">{selectedDays.has(day.toLowerCase()) ? day : '-'}</p>
				{/each}
			</div>
		</div>

		<!-- DEPARTURE TIME - ARRIVAL TIME DESKTOP -->
		<div class="hidden place-items-center text-29 font-medium desktop:grid">
			<div class="flex justify-between gap-2.5 text-[19px] font-semibold desktop:text-3xl">
				<span class="text-[20px]">{departTime}</span><IconArrowTailBlue /><span class="text-[20px]"
					>{arrivalTime}</span
				>
			</div>
		</div>

		<!-- CITY START - END DESKTOP -->
		<div
			class="hidden grid-cols-[1fr_auto_1fr] items-center gap-2.5 text-xs desktop:grid desktop:text-sm"
		>
			<span class="text-right"
				>{originCity}, <span class="text-gray-500">{originAirport}</span></span
			>
			<IconArrowTailBlue />
			<span class="text-left"
				>{destinationCity}, <span class="text-gray-500">{destinationAirport}</span></span
			>
		</div>

		<!-- WEEK DAYS DESKTOP -->
		<div class="hidden justify-start gap-2 desktop:flex">
			{#each weekDays as day}
				<p>{selectedDays.has(day.toLowerCase()) ? day : '-'}</p>
			{/each}
		</div>

		<!-- TABLET LAYOUT -->
		<div class="grid grid-cols-1 gap-2 tablet:grid desktop:hidden">
			<!-- DEPARTURE TIME - ARRIVAL TIME -->
			<div class="place-items-start text-sm font-medium tablet:block tablet:text-xl desktop:hidden">
				<div class="flex items-center justify-between gap-2.5 text-[19px] font-semibold">
					<span class="text-[20px]">{departTime}</span><IconArrowTailBlue /><span
						class="text-[20px]">{arrivalTime}</span
					>
				</div>
			</div>

			<!-- CITY START - END DESKTOP -->
			<div class="grid-cols-[1fr_auto_1fr] items-center gap-2.5 text-xs tablet:grid desktop:hidden">
				<span class="text-right"
					>{originCity}, <span class="text-gray-500">{originAirport}</span></span
				>
				<IconArrowTailBlue />
				<span class="text-left"
					>{destinationCity}, <span class="text-gray-500">{destinationAirport}</span></span
				>
			</div>

			<!-- WEEK DAYS DESKTOP -->
			<div class="hidden justify-start gap-2 tablet:flex desktop:hidden">
				{#each weekDays as day}
					<p>{selectedDays.has(day.toLowerCase()) ? day : '-'}</p>
				{/each}
			</div>
		</div>

		<!-- Кнопка "Найти билеты" -->
		<div class="mt-5 text-start tablet:mt-0 tablet:text-end">
			<a
				href={bookingUrl}
				class="text-sm text-nowrap tablet:text-base"
				target="_blank"
				rel="external nofollow noopener noreferrer"
				referrerpolicy="strict-origin-when-cross-origin"
				aria-label={bookingAriaLabel}
				title="Открыть предложение на сайте бронирования (в новой вкладке)">Найти билеты</a
			>
		</div>
	</div>
</div>
