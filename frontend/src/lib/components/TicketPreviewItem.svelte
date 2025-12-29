<script lang="ts">
	import type { Snippet } from 'svelte';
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
	}

	let { imgUrl, airline, iataCode, start, end, price, variant = 'default' }: Props = $props();
</script>

<div
	class={cn(
		'p-7.5 rounded-default relative flex overflow-hidden bg-white',
		variant === 'bordered' && 'border-gray-82/20 border'
	)}
>
	{@render badgeCheapest('top-left')}
	<div class="w-1/7 flex flex-col">
		{#if imgUrl}
			<img src={imgUrl} alt={airline} class="mb-2.5 h-12 w-12 object-contain" />
		{:else}
			<span>ЛОГО</span>
		{/if}
		<div class="text-sm">
			<span class="font-medium">{airline}</span>
			<span class="text-gray-500">{iataCode}</span>
		</div>
	</div>
	<div class="me-10 flex grow flex-col">
		<div class="text-29 border-b-gray-82/20 grid grid-cols-1 justify-between font-medium">
			<!-- START TIME - END TIME -->
			<div class="-mb-3 flex justify-between text-3xl font-semibold">
				<span>{start.time}</span>
				<span>{end.time}</span>
			</div>
			<!-- TIMELINE -->
			<div class="flex flex-col items-center justify-center gap-0.5 text-gray-500">
				<span class="text-base">9 ч 15 мин в пути</span>
				<div class="timeline">
					<div class="timeline__track"></div>
				</div>
				<span class=" text-xs">Без пересадок | Эконом</span>
			</div>
		</div>
		<div class="flex justify-between text-gray-500">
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
		<div class="flex justify-between text-sm">
			<span>{start.city}, <span class="text-gray-500">{start.airport}</span></span>
			<span>{end.city}, <span class="text-gray-500">{end.airport}</span></span>
		</div>
	</div>
	<div class="border-l-gray-82/20 w-2/7 grid grid-cols-1 justify-items-end border-l">
		<div>
			<span class="text-28 font-medium"
				>от {price.toLocaleString('ru-RU')}
				{currencyData.find((c) => c.code === activeCurrency.value?.code)?.symbol}</span
			>
		</div>
		<div class="flex items-end gap-2">
			<InfoButton />
			<SearchTicketsButton className="h-[37px] tablet:h-12.5 desktop:h-12.5"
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
			position === 'top-right' && 'rounded-bl-default end-2.5 top-2.5',
			position === 'top-left' && 'rounded-br-default start-0 top-0',
			position === 'bottom-right' && 'rounded-tl-default bottom-2.5 end-2.5',
			position === 'bottom-left' && 'rounded-tr-default bottom-2.5 start-2.5'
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
