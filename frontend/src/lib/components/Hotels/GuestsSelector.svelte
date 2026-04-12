<script lang="ts">
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { cn } from '$lib/utils';
	import { clickOutside } from '$lib/utils/clickOutside';

	interface Props {
		adults: number;
		children: number;
		className?: string;
	}

	let { adults = $bindable(2), children = $bindable(0), className = '' }: Props = $props();

	let open = $state(false);

	const guestsLabel = $derived.by(() => {
		const parts: string[] = [];
		if (adults > 0) {
			const word =
				adults === 1 ? 'взрослый' : adults >= 2 && adults <= 4 ? 'взрослых' : 'взрослых';
			parts.push(`${adults} ${word}`);
		}
		if (children > 0) {
			const word =
				children === 1 ? 'ребёнок' : children >= 2 && children <= 4 ? 'ребёнка' : 'детей';
			parts.push(`${children} ${word}`);
		}
		return parts.length > 0 ? parts.join(', ') : 'Гости';
	});

	function updateAdults(delta: number) {
		adults = Math.max(1, Math.min(10, adults + delta));
	}

	function updateChildren(delta: number) {
		children = Math.max(0, Math.min(6, children + delta));
	}
</script>

<div class={cn('relative', className)} use:clickOutside={() => (open = false)}>
	<!-- Trigger button -->
	<button
		type="button"
		onclick={() => (open = !open)}
		class="flex h-[65px] w-full items-center rounded-sm border-2 border-transparent bg-white px-5 py-4 transition-all hover:bg-gray-100 focus:border-accent-blue focus:outline-none active:bg-gray-200"
	>
		<div class="flex items-center gap-[7px]">
			<span class="text-base font-normal whitespace-nowrap text-black">{guestsLabel}</span>
			<IconChevronRight
				class={cn('size-6 text-accent-blue transition-transform', open && 'rotate-90')}
				aria-hidden="true"
			/>
		</div>
	</button>

	<!-- Dropdown -->
	{#if open}
		<div
			class="absolute top-full left-0 z-50 mt-1 w-full min-w-[280px] rounded-sm bg-white shadow-[0px_8px_24px_rgba(149,157,165,0.2)]"
		>
			<!-- Adults -->
			<div class="flex items-center justify-between border-b border-gray-100 px-5 py-[17px]">
				<div class="flex flex-col">
					<p class="text-lg leading-[21px] font-normal text-black">Взрослые</p>
					<p class="text-sm leading-[22px] font-normal text-accent-blue">12 лет и старше</p>
				</div>
				<div class="flex items-center gap-0">
					<button
						type="button"
						onclick={() => updateAdults(-1)}
						disabled={adults <= 1}
						class="flex size-[30px] items-center justify-center rounded-full bg-[#EFEFEF] transition-opacity disabled:opacity-50"
						aria-label="Уменьшить количество взрослых"
					>
						<span class="h-[1.5px] w-[11.5px] bg-[#212121]"></span>
					</button>
					<div class="flex h-5 w-[30px] items-center justify-center px-2">
						<span class="text-center text-sm leading-[140%] font-normal text-black">{adults}</span>
					</div>
					<button
						type="button"
						onclick={() => updateAdults(1)}
						disabled={adults >= 10}
						class="flex size-[30px] items-center justify-center rounded-full bg-accent-blue transition-opacity hover:opacity-90 disabled:opacity-50"
						aria-label="Увеличить количество взрослых"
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

			<!-- Children -->
			<div class="flex items-center justify-between px-5 py-[17px]">
				<div class="flex flex-col">
					<p class="text-lg leading-[21px] font-normal text-black">Дети</p>
					<p class="text-sm leading-[22px] font-normal text-accent-blue">от 2 до 11 лет</p>
				</div>
				<div class="flex items-center gap-0">
					<button
						type="button"
						onclick={() => updateChildren(-1)}
						disabled={children <= 0}
						class="flex size-[30px] items-center justify-center rounded-full bg-[#EFEFEF] transition-opacity disabled:opacity-50"
						aria-label="Уменьшить количество детей"
					>
						<span class="h-[1.5px] w-[11.5px] bg-[#212121]"></span>
					</button>
					<div class="flex h-5 w-[30px] items-center justify-center px-2">
						<span class="text-center text-sm leading-[140%] font-normal text-black"
							>{children}</span
						>
					</div>
					<button
						type="button"
						onclick={() => updateChildren(1)}
						disabled={children >= 6}
						class="flex size-[30px] items-center justify-center rounded-full bg-accent-blue transition-opacity hover:opacity-90 disabled:opacity-50"
						aria-label="Увеличить количество детей"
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
		</div>
	{/if}
</div>
