<script lang="ts">
	import InfoButton from './InfoButton.svelte';
	import SearchTicketsButton from './SearchTicketsButton.svelte';
	import { cn, currencyData } from '$lib/utils';
	import { activeCurrency } from '$lib/share.svelte';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	import type { EnrichedFlightTicket } from '$lib/server/cms/flights-types';

	interface Props {
		ticket: EnrichedFlightTicket;
		bordered?: boolean;
	}

	let { ticket, bordered = false }: Props = $props();

	const imgUrl = $derived(
		ticket.airline?.iataCode ? getAirlineLogoUrl(ticket.airline.iataCode) : ''
	);
	const airlineName = $derived(ticket.airline?.name || 'Неизвестная авиакомпания');
	const iataCode = $derived(ticket.airline?.iataCode || '-');

	const start = $derived({
		city: ticket.origin?.name || ticket.origin?.iataCode || '-',
		airport:
			ticket.originAirport?.name ||
			ticket.originAirport?.iataCode ||
			ticket.origin?.iataCode ||
			'-',
		time: new Date(ticket.departDate).toLocaleTimeString('ru-RU', {
			hour: '2-digit',
			minute: '2-digit'
		}),
		date: ticket.departDate
	});

	const end = $derived({
		city: ticket.destination?.name || ticket.destination?.iataCode || '-',
		airport:
			ticket.destinationAirport?.name ||
			ticket.destinationAirport?.iataCode ||
			ticket.destination?.iataCode ||
			'-',
		time: ticket.arrivalDate
			? new Date(ticket.arrivalDate).toLocaleTimeString('ru-RU', {
					hour: '2-digit',
					minute: '2-digit'
				})
			: '—',
		date: ticket.arrivalDate || ticket.departDate
	});

	const price = $derived(ticket.price);
	const transfers = $derived(ticket.transfers ?? 0);
	const tripClass = $derived(ticket.tripClass ?? 0);
	const duration = $derived(ticket.duration);
	const isCheapest = $derived(ticket.badges?.includes('cheapest') ?? false);
	const isFastest = $derived(ticket.badges?.includes('fastest') ?? false);
	const isLongLayover = $derived(ticket.badges?.includes('long_layover') ?? false);
	const bookingUrl = $derived(ticket.bookingUrl);

	// Рассчитать длительность полета из дат, если не указана
	const calculatedDuration = $derived.by(() => {
		if (duration) return duration;
		const startDate = new Date(start.date);
		const endDate = new Date(end.date);
		return Math.floor((endDate.getTime() - startDate.getTime()) / (1000 * 60));
	});

	// Форматировать длительность
	const formattedDuration = $derived.by(() => {
		const mins = calculatedDuration;
		const hours = Math.floor(mins / 60);
		const minutes = mins % 60;
		return `${hours} ч ${minutes} мин в пути`;
	});

	// Текст пересадок
	const transfersText = $derived.by(() => {
		if (transfers === 0) return 'Без пересадок';
		if (transfers === 1) return '1 пересадка';
		return `${transfers} пересадки`;
	});

	// Класс билета
	const tripClassText = $derived.by(() => {
		if (tripClass === 0) return 'Эконом';
		if (tripClass === 1) return 'Бизнес';
		return 'Первый класс';
	});
	const bookingAriaLabel = $derived.by(
		() =>
			`Найти билеты: ${start.city} (${start.airport}) — ${end.city} (${end.airport}), ${price.toLocaleString('ru-RU')} ${currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}`
	);
</script>

<div
	class={cn(
		'relative flex flex-col overflow-hidden rounded-default bg-white p-3.5 tablet:p-7.5 desktop:flex-row',
		bordered && 'border border-gray-82/20'
	)}
>
	{#if isCheapest}
		{@render badgeCheapest('top-left')}
	{/if}
	{#if isFastest}
		{@render badgeFastest('top-right')}
	{/if}
	{#if isLongLayover}
		{@render badgeLongOver('bottom-left')}
	{/if}

	<div
		class="mb-7 flex w-full flex-col
	justify-between tablet:mb-9 tablet:grid
	tablet:grid-cols-[0.2fr_1fr] desktop:mb-0
	desktop:grid-cols-[0.3fr_1fr]
	"
	>
		<!-- Airline Logo and Info -->
		<div class="mb-7 flex items-center gap-2.5 tablet:mb-0">
			{#if imgUrl}
				<img src={imgUrl} alt={airlineName} class="mb-2.5 h-12 w-12 object-contain" />
			{:else}
				<span>ЛОГО</span>
			{/if}
			<div class="flex flex-col gap-0.5 text-sm">
				<span class="font-medium">{airlineName}</span>
				<span class="text-gray-500">{iataCode}</span>
			</div>
		</div>
		<!-- Flight Time and Details -->
		<div class="flex grow flex-col desktop:me-14">
			<div class="grid grid-cols-1 justify-between border-b-gray-82/20 text-29 font-medium">
				<!-- START TIME - END TIME -->
				<div class="-mb-3 flex justify-between text-[19px] font-semibold desktop:text-3xl">
					<span>{start.time}</span>
					<span>{end.time}</span>
				</div>
				<!-- TIMELINE -->
				<div class="flex flex-col items-center justify-center gap-0.5 text-gray-500">
					<span class="text-xs desktop:text-base">{formattedDuration}</span>
					<div class="timeline">
						<div class="timeline__track"></div>
					</div>
					<span class={cn('text-xs', transfers > 0 && 'text-accent-blue')}
						>{transfersText} | {tripClassText}</span
					>
				</div>
			</div>
			<div class="flex justify-between text-xs text-gray-500 desktop:text-base">
				<span
					>{new Date(start.date).toLocaleDateString('ru-RU', {
						day: 'numeric',
						month: 'long',
						weekday: 'short'
					})}</span
				>
				<span
					>{new Date(end.date).toLocaleDateString('ru-RU', {
						day: 'numeric',
						month: 'long',
						weekday: 'short'
					})}</span
				>
			</div>
			<div class="flex justify-between text-xs desktop:text-sm">
				<span>{start.city}, <span class="text-gray-500">{start.airport}</span></span>
				<span>{end.city}, <span class="text-gray-500">{end.airport}</span></span>
			</div>
		</div>
	</div>
	<!-- Price and Buy Button -->
	<div
		class="
		flex justify-between tablet:grid tablet:grid-cols-[0.2fr_1fr] tablet:justify-items-end
		desktop:w-2/7 desktop:grid-cols-1 desktop:border-l
		desktop:border-l-gray-82/20 desktop:pl-10
		"
	>
		<div class="grid place-items-center tablet:justify-self-start desktop:justify-self-end">
			<span class="text-lg font-medium whitespace-nowrap tablet:text-28"
				>от {price.toLocaleString('ru-RU')}
				{currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}</span
			>
		</div>
		<div class="flex items-end gap-2 tablet:w-full tablet:flex-1">
			<InfoButton />
			<SearchTicketsButton
				href={bookingUrl}
				ariaLabel={bookingAriaLabel}
				className="h-9.25 tablet:h-12.5 desktop:h-12.5 tablet:w-full w-[136px]"
				>Найти билеты</SearchTicketsButton
			>
		</div>
	</div>
</div>

{#snippet badgeCheapest(
	position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' = 'top-left'
)}
	{@render badgeRoot(position, 'Самый дешевый', 'green')}
{/snippet}

{#snippet badgeFastest(
	position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' = 'top-left'
)}
	{@render badgeRoot(position, 'Самый быстрый', 'yellow')}
{/snippet}

{#snippet badgeLongOver(
	position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' = 'top-left'
)}
	{@render badgeRoot(position, 'Долгая пересадка', 'red')}
{/snippet}

{#snippet badgeRoot(
	position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' = 'top-left',
	name: string,
	variant: 'yellow' | 'red' | 'green' = 'yellow'
)}
	<div
		class={cn(
			'absolute z-10 bg-yellow-500 px-5 py-1.25 text-xs font-medium text-white',
			variant === 'red' && 'bg-red-500',
			variant === 'green' && 'bg-green-500',
			position === 'top-right' && 'end-0 top-0 rounded-bl-default tablet:rounded-bl-default',
			position === 'top-left' &&
				'start-0 top-0 rounded-br-default tablet:start-0 tablet:rounded-br-default',
			position === 'bottom-right' && 'tablet:end-0 tablet:bottom-0 tablet:rounded-tl-default',
			position === 'bottom-left' && 'rounded-tr-default tablet:start-0 tablet:bottom-0'
		)}
	>
		{name}
	</div>
{/snippet}

<style>
	.timeline {
		display: flex;
		align-items: center;
		width: 100%; /* will shrink/grow with parent */
		gap: 0.5rem;
	}

	.timeline__track {
		position: relative;
		flex: 1;
		height: 2px;
		background: #dcdfe3; /* use your gray token */
	}

	.timeline__track::before,
	.timeline__track::after {
		content: '';
		position: absolute;
		top: 50%;
		width: 10px;
		height: 10px;
		border-radius: 999px;
		background: #dcdfe3; /* same gray token */
		transform: translateY(-50%);
	}

	.timeline__track::before {
		left: 0;
	}
	.timeline__track::after {
		right: 0;
	}
</style>
