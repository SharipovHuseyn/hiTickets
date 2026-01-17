<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		adults: number;
		children: number;
		infants: number;
		cabinClass: 'economy' | 'business';
		onUpdate: (data: {
			adults: number;
			children: number;
			infants: number;
			cabinClass: 'economy' | 'business';
		}) => void;
		class?: string;
	}

	let {
		adults = $bindable(1),
		children = $bindable(0),
		infants = $bindable(0),
		cabinClass = $bindable('economy'),
		onUpdate,
		class: className = ''
	}: Props = $props();

	function updateAdults(delta: number) {
		const newValue = Math.max(1, adults + delta);
		adults = newValue;
		notifyUpdate();
	}

	function updateChildren(delta: number) {
		const newValue = Math.max(0, children + delta);
		children = newValue;
		notifyUpdate();
	}

	function updateInfants(delta: number) {
		const newValue = Math.max(0, infants + delta);
		infants = newValue;
		notifyUpdate();
	}

	function selectCabinClass(value: 'economy' | 'business') {
		cabinClass = value;
		notifyUpdate();
	}

	function notifyUpdate() {
		onUpdate({
			adults,
			children,
			infants,
			cabinClass
		});
	}
</script>

<div
	class={cn(
		'w-[379px] bg-white rounded-sm shadow-[0px_8px_24px_rgba(149,157,165,0.2)]',
		className
	)}
>
	<!-- Взрослые -->
	<div class="flex items-center justify-between px-5 py-[17px] border-b border-gray-100">
		<div class="flex flex-col">
			<p class="text-lg font-normal text-black leading-[21px]">Взрослые</p>
			<p class="text-sm font-normal text-accent-blue leading-[22px]">12 лет и старше</p>
		</div>
		<div class="flex items-center gap-0">
			<button
				type="button"
				onclick={() => updateAdults(-1)}
				disabled={adults <= 1}
				class="flex items-center justify-center size-[30px] rounded-full bg-[#EFEFEF] transition-opacity disabled:opacity-50"
				aria-label="Уменьшить количество взрослых"
			>
				<span class="w-[11.5px] h-[1.5px] bg-[#212121]"></span>
			</button>
			<div class="flex items-center justify-center w-[30px] h-5 px-2">
				<span class="text-sm font-normal text-black leading-[140%] text-center">{adults}</span>
			</div>
			<button
				type="button"
				onclick={() => updateAdults(1)}
				class="flex items-center justify-center size-[30px] rounded-full bg-accent-blue transition-opacity hover:opacity-90"
				aria-label="Увеличить количество взрослых"
			>
				<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
					<path d="M6 1V11M1 6H11" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
				</svg>
			</button>
		</div>
	</div>

	<!-- Дети -->
	<div class="flex items-center justify-between px-5 py-[17px] border-b border-gray-100">
		<div class="flex flex-col">
			<p class="text-lg font-normal text-black leading-[21px]">Дети</p>
			<p class="text-sm font-normal text-accent-blue leading-[22px]">от 2 до 11 лет</p>
		</div>
		<div class="flex items-center gap-0">
			<button
				type="button"
				onclick={() => updateChildren(-1)}
				disabled={children <= 0}
				class="flex items-center justify-center size-[30px] rounded-full bg-[#EFEFEF] transition-opacity disabled:opacity-50"
				aria-label="Уменьшить количество детей"
			>
				<span class="w-[11.5px] h-[1.5px] bg-[#212121]"></span>
			</button>
			<div class="flex items-center justify-center w-[30px] h-5 px-2">
				<span class="text-sm font-normal text-black leading-[140%] text-center">{children}</span>
			</div>
			<button
				type="button"
				onclick={() => updateChildren(1)}
				class="flex items-center justify-center size-[30px] rounded-full bg-accent-blue transition-opacity hover:opacity-90"
				aria-label="Увеличить количество детей"
			>
				<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
					<path d="M6 1V11M1 6H11" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
				</svg>
			</button>
		</div>
	</div>

	<!-- Младенцы -->
	<div class="flex items-center justify-between px-5 py-[17px] border-b border-gray-100">
		<div class="flex flex-col">
			<p class="text-lg font-normal text-black leading-[21px]">Младенцы</p>
			<p class="text-sm font-normal text-accent-blue leading-[22px]">Младше 2 лет, без места</p>
		</div>
		<div class="flex items-center gap-0">
			<button
				type="button"
				onclick={() => updateInfants(-1)}
				disabled={infants <= 0}
				class="flex items-center justify-center size-[30px] rounded-full bg-[#EFEFEF] transition-opacity disabled:opacity-50"
				aria-label="Уменьшить количество младенцев"
			>
				<span class="w-[11.5px] h-[1.5px] bg-[#212121]"></span>
			</button>
			<div class="flex items-center justify-center w-[30px] h-5 px-2">
				<span class="text-sm font-normal text-black leading-[140%] text-center">{infants}</span>
			</div>
			<button
				type="button"
				onclick={() => updateInfants(1)}
				class="flex items-center justify-center size-[30px] rounded-full bg-accent-blue transition-opacity hover:opacity-90"
				aria-label="Увеличить количество младенцев"
			>
				<svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
					<path d="M6 1V11M1 6H11" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
				</svg>
			</button>
		</div>
	</div>

	<!-- Выбор класса -->
	<div class="flex items-center justify-center px-5 py-[15px] bg-[#F0F2F6] rounded-b-sm border-b border-gray-100">
		<div class="flex items-center gap-[43px]">
			<!-- Эконом класс -->
			<button
				type="button"
				onclick={() => selectCabinClass('economy')}
				class="flex items-center gap-[10px]"
			>
				<div class="relative size-5">
					<div
						class={cn(
							'size-5 rounded-full border-2 transition-colors',
							cabinClass === 'economy' ? 'border-accent-blue' : 'border-gray-400'
						)}
					></div>
					{#if cabinClass === 'economy'}
						<div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[10px] rounded-full bg-accent-blue"></div>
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
				class="flex items-center gap-[10px]"
			>
				<div class="relative size-5">
					<div
						class={cn(
							'size-5 rounded-full border-2 transition-colors',
							cabinClass === 'business' ? 'border-accent-blue' : 'border-gray-400'
						)}
					></div>
					{#if cabinClass === 'business'}
						<div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[10px] rounded-full bg-accent-blue"></div>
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
</div>
