<script lang="ts">
	import InfoButton from './InfoButton.svelte';
	import SearchTicketsButton from './SearchTicketsButton.svelte';
	import { cn, currencyData } from '$lib/utils';
	import { activeCurrency } from '$lib/share.svelte';

	interface Props {
		imgUrl: string;
		airline: string;
		iataCode: string;
		start: { city: string; airport: string; time: string; date: string };
		end: { city: string; airport: string; time: string; date: string };
		price: number;
		variant?: 'bordered' | 'default';
		transfers?: number;
		tripClass?: 0 | 1 | 2;
		duration?: number; // в минутах
		isCheapest?: boolean;
		isFastest?: boolean;
		isLongLayover?: boolean;
		bookingUrl?: string;
	}

	let {
		imgUrl,
		airline,
		iataCode,
		start,
		end,
		price,
		variant = 'default',
		transfers = 0,
		tripClass = 0,
		duration,
		isCheapest = false,
		isFastest = false,
		isLongLayover = false,
		bookingUrl
	}: Props = $props();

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
</script>

<div
	class={cn(
		'tablet:p-7.5 p-3.5 rounded-default relative flex flex-col desktop:flex-row overflow-hidden bg-white',
		variant === 'bordered' && 'border-gray-82/20 border'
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

	<div class="flex w-full justify-between mb-7 
	tablet:mb-9 tablet:grid tablet:grid-cols-[0.2fr_1fr] 
	desktop:grid-cols-[0.3fr_1fr] desktop:mb-0 
	flex-col
	">
		<!-- Airline Logo and Info -->
		<div class="flex items-center gap-2.5 mb-7 tablet:mb-0">
			{#if imgUrl}
				<img src={imgUrl} alt={airline} class="mb-2.5 h-12 w-12 object-contain" />
			{:else}
				<span>ЛОГО</span>
			{/if}
			<div class="flex flex-col gap-0.5 text-sm">
				<span class="font-medium">{airline}</span>
				<span class="text-gray-500">{iataCode}</span>
			</div>
		</div>
		<!-- Flight Time and Details -->
		<div class="desktop:me-14 flex grow flex-col">
			<div class="text-29 border-b-gray-82/20 grid grid-cols-1 justify-between font-medium">
				<!-- START TIME - END TIME -->
				<div class="-mb-3 flex justify-between text-[19px] desktop:text-3xl font-semibold">
					<span>{start.time}</span>
					<span>{end.time}</span>
				</div>
				<!-- TIMELINE -->
				<div class="flex flex-col items-center justify-center gap-0.5 text-gray-500">
					<span class="desktop:text-base text-xs">{formattedDuration}</span>
					<div class="timeline">
						<div class="timeline__track"></div>
					</div>
					<span class="text-xs">{transfersText} | {tripClassText}</span>
				</div>
			</div>
			<div class="flex justify-between text-gray-500 desktop:text-base text-xs">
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
			<div class="flex justify-between desktop:text-sm text-xs">
				<span>{start.city}, <span class="text-gray-500">{start.airport}</span></span>
				<span>{end.city}, <span class="text-gray-500">{end.airport}</span></span>
			</div>
		</div>
	</div>
	<!-- Price and Buy Button -->
	<div
		class="
		desktop:border-l-gray-82/20 desktop:w-2/7 desktop:border-l desktop:grid-cols-1 desktop:pl-10
		tablet:grid tablet:grid-cols-[0.2fr_1fr] tablet:justify-items-end
		flex justify-between
		"
	>
		<div class="tablet:justify-self-start desktop:justify-self-end grid place-items-center">
			<span class="text-lg tablet:text-28 font-medium whitespace-nowrap"
				>от {price.toLocaleString('ru-RU')}
				{currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}</span
			>
		</div>
		<div class="flex items-end gap-2 tablet:flex-1 tablet:w-full">
			<InfoButton />
			<SearchTicketsButton href={bookingUrl} className="h-9.25 tablet:h-12.5 desktop:h-12.5 tablet:w-full w-[136px]"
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
			'py-1.25 absolute z-10 bg-yellow-500 px-5 text-xs font-medium text-white',
			variant === 'red' && 'bg-red-500',
			variant === 'green' && 'bg-green-500',
			position === 'top-right' && 'tablet:rounded-bl-default rounded-bl-default end-0 top-0',
			position === 'top-left' && 'tablet:rounded-br-default rounded-bl-default tablet:start-0 top-0 end-0',
			position === 'bottom-right' && 'tablet:rounded-tl-default tablet:bottom-0 tablet:end-0',
			position === 'bottom-left' && 'rounded-tr-default tablet:bottom-0 tablet:start-0'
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
