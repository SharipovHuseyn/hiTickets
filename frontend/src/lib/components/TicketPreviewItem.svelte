<script lang="ts">
	import type { Snippet } from 'svelte';
	import InfoButton from './InfoButton.svelte';
	import SearchTicketsButton from './SearchTicketsButton.svelte';

	interface Props {
		imgUrl: string;
		airline: string;
		iataCode: string;
		start: { city: string; airport: string; time: string; date: string };
		end: { city: string; airport: string; time: string; date: string };
		price: number;
	}

	let { imgUrl, airline, iataCode, start, end, price }: Props = $props();
</script>

<div class="p-7.5 rounded-default flex bg-white">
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
		<div class="text-29 border-b-gray-82/20 flex justify-between border-b font-medium">
			<span>{start.time}</span>
			<span>{end.time}</span>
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
		<div class="flex justify-between text-gray-500">
			<span>{start.city}, {start.airport}</span>
			<span>{end.city}, {end.airport}</span>
		</div>
	</div>
	<div class="border-l-gray-82/20 w-2/7 flex flex-col items-end border-l">
		<div><span class="text-28 font-medium">от {price} ₽</span></div>
		<div class="flex items-end gap-2">
			<InfoButton />
			<SearchTicketsButton className="h-[37px] tablet:h-12.5 desktop:h-12.5"
				>Найти билеты</SearchTicketsButton
			>
		</div>
	</div>
</div>
