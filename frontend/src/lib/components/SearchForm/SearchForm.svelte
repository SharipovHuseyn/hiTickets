<script lang="ts">
	import SearchInput from './SearchInput.svelte';
	import DateInput from './DateInput.svelte';
	import PassengerSelector from './PassengerSelector.svelte';
	import IconCompareArrows from '$lib/assets/figma/icons/IconCompareArrows.svelte';
	import { cn } from '$lib/utils';

	interface LocationData {
		name: string;
		iataCode: string;
	}

	interface SearchFormProps {
		class?: string;
		from?: LocationData | null;
		to?: LocationData | null;
	}

	let {
		class: className = '',
		from: fromProp = null,
		to: toProp = null
	}: SearchFormProps = $props();

	// Инициализируем поля формы из props
	let from = $state(fromProp?.name || '');
	let fromCode = $state(fromProp?.iataCode || '');
	let to = $state(toProp?.name || '');
	let toCode = $state(toProp?.iataCode || '');
	let departureDate = $state('12 сентября, ср');
	let returnDate = $state('');
	let passengers = $state(1);
	let cabinClass = $state('Эконом класс');

	// Реактивно обновляем поля при изменении props
	$effect(() => {
		if (fromProp) {
			from = fromProp.name;
			fromCode = fromProp.iataCode;
		}
		if (toProp) {
			to = toProp.name;
			toCode = toProp.iataCode;
		}
	});

	function swapCities() {
		[from, to] = [to, from];
		[fromCode, toCode] = [toCode, fromCode];
	}

	function handleSearch() {
		console.log('Search:', { from, to, departureDate, returnDate, passengers, cabinClass });
	}
</script>

<div
	class={cn(
		'w-full rounded-default border border-gray-400 bg-white/17 p-5 backdrop-blur-[3px]',
		className
	)}
>
	<div class="flex w-full items-center justify-between gap-2">
		<!-- From/To Section -->
		<div class="relative inline-grid grid-cols-[max-content] grid-rows-[max-content]">
			<SearchInput
				bind:value={from}
				bind:iataCode={fromCode}
				placeholder="Откуда"
				className="col-1 row-1 w-[212px]"
			/>
			<SearchInput
				bind:value={to}
				bind:iataCode={toCode}
				placeholder="Куда"
				className="col-1 row-1 ml-[220px]"
			/>

			<!-- Swap Button -->
			<button
				type="button"
				onclick={swapCities}
				class="col-1 row-1 mt-[18px] ml-[201px] flex size-[30px] items-center justify-center rounded-full bg-accent-blue transition-all hover:bg-hover-blue active:bg-active-blue"
				aria-label="Поменять города местами"
			>
				<IconCompareArrows class="size-[22px] text-white" aria-hidden="true" />
			</button>
		</div>

		<!-- Dates Section -->
		<div class="rounded-small h-[65px] w-[376px] shrink-0 overflow-hidden bg-white">
			<div class="flex h-full w-full items-center justify-between">
				<DateInput
					bind:value={departureDate}
					placeholder="Туда"
					showClose={!!departureDate}
					className="border-gray-border rounded-l-small w-[188px] border-r rounded-sm"
				/>
				<DateInput
					bind:value={returnDate}
					placeholder="Обратно"
					showClose={!!returnDate}
					className="w-[188px] rounded-sm"
				/>
			</div>
		</div>

		<!-- Passengers Section -->
		<PassengerSelector bind:passengers bind:cabinClass className="w-[165px]" />

		<!-- Search Button -->
		<button
			type="button"
			onclick={handleSearch}
			class="rounded-small flex cursor-pointer items-center justify-center rounded-sm border border-accent-blue bg-accent-blue px-7 py-[21px] text-base font-medium whitespace-nowrap text-white transition-all hover:bg-hover-blue active:bg-active-blue"
		>
			Найти билеты
		</button>
	</div>
</div>
