<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		adults: number;
		children: number;
		infants: number;
		cabinClass: 'economy' | 'business';
		class?: string;
	}

	let {
		adults = $bindable(1),
		children = $bindable(0),
		infants = $bindable(0),
		cabinClass = $bindable('economy'),
		class: className = ''
	}: Props = $props();

	function updateAdults(delta: number) {
		adults = Math.max(1, adults + delta);
	}

	function updateChildren(delta: number) {
		children = Math.max(0, children + delta);
	}

	function updateInfants(delta: number) {
		infants = Math.max(0, infants + delta);
	}

	function selectCabinClass(value: 'economy' | 'business') {
		cabinClass = value;
	}
</script>

<div
	class={cn('w-[379px] rounded-sm bg-white shadow-[0px_8px_24px_rgba(149,157,165,0.2)]', className)}
>
	<!-- Взрослые -->
	{@render passengerSelectControls(
		'Взрослые',
		'12 лет и старше',
		() => updateAdults(1),
		() => updateAdults(-1),
		() => adults <= 1,
		adults
	)}

	<!-- Дети -->
	{@render passengerSelectControls(
		'Дети',
		'от 2 до 11 лет',
		() => updateChildren(1),
		() => updateChildren(-1),
		() => children <= 0,
		children
	)}

	<!-- Младенцы -->
	{@render passengerSelectControls(
		'Младенцы',
		'Младше 2 лет, без места',
		() => updateInfants(1),
		() => updateInfants(-1),
		() => infants <= 0,
		infants
	)}

	<!-- Выбор класса -->
	{@render ticketClassSelectors()}
</div>

{#snippet passengerSelectControls(
	title: string,
	subtitle: string,
	onIncrement: () => void,
	onDecrement: () => void,
	disabledRule: () => boolean,
	value: number
)}
	<div class="flex items-center justify-between border-b border-gray-100 px-5 py-[17px]">
		<div class="flex flex-col">
			<p class="text-lg font-normal leading-[21px] text-black">{title}</p>
			<p class="text-accent-blue text-sm font-normal leading-[22px]">{subtitle}</p>
		</div>
		<div class="flex items-center gap-0">
			<button
				type="button"
				onclick={onDecrement}
				disabled={disabledRule()}
				class="flex size-[30px] items-center justify-center rounded-full bg-[#EFEFEF] transition-opacity disabled:opacity-50"
				aria-label="Уменьшить количество пассажиров"
			>
				<span class="h-[1.5px] w-[11.5px] bg-[#212121]"></span>
			</button>
			<div class="flex h-5 w-[30px] items-center justify-center px-2">
				<span class="text-center text-sm font-normal leading-[140%] text-black">{value}</span>
			</div>
			<button
				type="button"
				onclick={onIncrement}
				class="bg-accent-blue flex size-[30px] items-center justify-center rounded-full transition-opacity hover:opacity-90"
				aria-label="Увеличить количество пассажиров"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 12 12"
					fill="none"
					xmlns="http://www.w3.org/2000/svg"
				>
					<path d="M6 1V11M1 6H11" stroke="white" stroke-width="1.5" stroke-linecap="round" />
				</svg>
			</button>
		</div>
	</div>
{/snippet}

{#snippet ticketClassSelectors()}
	<div
		class="flex items-center justify-center rounded-b-sm border-b border-gray-100 bg-[#F0F2F6] px-5 py-[15px]"
	>
		<div class="flex items-center gap-[43px]">
			<!-- Эконом класс -->
			<button
				type="button"
				onclick={() => selectCabinClass('economy')}
				class="flex items-center gap-2.5"
			>
				<div class="relative size-5">
					<div
						class={cn(
							'size-5 rounded-full border-2 transition-colors',
							cabinClass === 'economy' ? 'border-accent-blue' : 'border-gray-400'
						)}
					></div>
					{#if cabinClass === 'economy'}
						<div
							class="bg-accent-blue absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
						></div>
					{/if}
				</div>
				<span
					class={cn(
						'text-base font-normal leading-[140%]',
						cabinClass === 'economy' ? 'text-accent-blue' : 'text-black'
					)}
				>
					Эконом класс
				</span>
			</button>

			<!-- Бизнес класс -->
			<button
				type="button"
				onclick={() => selectCabinClass('business')}
				class="flex items-center gap-2.5"
			>
				<div class="relative size-5">
					<div
						class={cn(
							'size-5 rounded-full border-2 transition-colors',
							cabinClass === 'business' ? 'border-accent-blue' : 'border-gray-400'
						)}
					></div>
					{#if cabinClass === 'business'}
						<div
							class="bg-accent-blue absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
						></div>
					{/if}
				</div>
				<span
					class={cn(
						'text-base font-normal leading-[140%]',
						cabinClass === 'business' ? 'text-accent-blue' : 'text-black'
					)}
				>
					Бизнес класс
				</span>
			</button>
		</div>
	</div>
{/snippet}
