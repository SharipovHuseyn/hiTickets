<script lang="ts">
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import IconLocationPin from '$lib/assets/figma/icons/IconLocationPin.svelte';
	import IconQuestionBubbles from '$lib/assets/figma/icons/IconQuestionBubbles.svelte';
	import IconShield from '$lib/assets/figma/icons/IconShield.svelte';
	import IconWallet from '$lib/assets/figma/icons/IconWallet.svelte';
	import DateInput from '$lib/components/SearchForm/DateInput.svelte';
	import { cn } from '$lib/utils';
	import { clickOutside } from '$lib/utils/clickOutside';

	interface Props {
		className?: string;
	}

	let { className }: Props = $props();

	// TODO: wire up to hotels search state / API
	let destination = $state('');
	let checkIn = $state('');
	let checkOut = $state('');
	let adults = $state(2);
	let children = $state(1);
	let showGuestsDropdown = $state(false);

	const guestsLabel = $derived.by(() => {
		const parts: string[] = [];
		if (adults > 0) parts.push(`${adults} ${adults === 1 ? 'взрослый' : 'взрослых'}`);
		if (children > 0) parts.push(`${children} ${children === 1 ? 'ребёнок' : 'ребёнка'}`);
		return parts.length > 0 ? parts.join(', ') : 'Гости';
	});

	const popularDestinations = ['Москва', 'Сочи', 'Карелия', 'Казань', 'Санкт-Петербург'];

	function handleSearch() {
		// TODO: navigate to /hotels/search with search params
		console.log('Hotels search:', { destination, checkIn, checkOut, adults, children });
	}

	function handlePopularClick(dest: string) {
		destination = dest;
	}
</script>

<section
	class={cn(
		'relative mx-auto flex w-full rounded-b-default px-4 desktop:max-w-[1200px]',
		className
	)}
>
	<div class="my-10 flex h-full w-full flex-col justify-between">
		<!-- Title and Subtitle -->
		<div class="mb-7.5 text-white">
			<h1 class="mb-[15px] text-[26px] font-semibold tablet:text-[50px]">
				Найдётся жильё для каждого
			</h1>
			<p>
				Квартиры, отели, гостевые дома — 390 тысяч вариантов для поездок по России и зарубежью
			</p>
		</div>

		<!-- Search Form -->
		<div class="relative w-full">
			<div
				class="w-full rounded-default border border-gray-400 bg-white/17 p-2.5 backdrop-blur-[3px] tablet:p-5"
			>
				<div class="flex w-full flex-col items-center gap-2 desktop:flex-row">
					<!-- Destination -->
					<div class="relative h-[65px] w-full min-w-0 overflow-hidden rounded-sm bg-white">
						<input
							type="text"
							bind:value={destination}
							placeholder="Куда хотите поехать?"
							class="h-full w-full border-2 border-transparent bg-white px-5 py-[21.5px] text-black placeholder:text-gray-500 focus:border-accent-blue focus:outline-none"
						/>
						<span
							class="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 text-gray-400"
						>
							<IconLocationPin class="size-5" />
						</span>
					</div>

					<div class="flex w-full flex-col gap-2 tablet:flex-row">
						<!-- Dates -->
						<div
							class="flex h-[65px] w-full items-center overflow-hidden rounded-sm bg-white tablet:flex-1"
						>
							<DateInput
								bind:value={checkIn}
								placeholder="Заезд"
								name="check-in"
								showClose={!!checkIn}
								className="rounded-l-sm border-r"
							/>
							<DateInput
								bind:value={checkOut}
								placeholder="Выезд"
								name="check-out"
								showClose={!!checkOut}
								className="rounded-r-sm border-l"
							/>
						</div>

						<div class="flex flex-col gap-2 tablet:flex-1 tablet:flex-row">
							<!-- Guests -->
							<div
								class="relative w-full"
								use:clickOutside={() => {
									showGuestsDropdown = false;
								}}
							>
								<button
									type="button"
									onclick={() => (showGuestsDropdown = !showGuestsDropdown)}
									class="flex h-[65px] w-full items-center justify-between rounded-sm border-2 border-transparent bg-white px-5 py-4 transition-all hover:bg-gray-100 focus:border-accent-blue focus:outline-none active:bg-gray-200"
								>
									<span class="text-base font-normal text-black">{guestsLabel}</span>
									<IconChevronRight
										class={cn(
											'size-6 text-accent-blue transition-transform',
											showGuestsDropdown && 'rotate-90'
										)}
										aria-hidden="true"
									/>
								</button>
								<!-- TODO: guests dropdown (adults/children selector) -->
							</div>

							<!-- Search Button -->
							<button
								onclick={handleSearch}
								class="flex w-full cursor-pointer items-center justify-center rounded-sm border border-accent-blue bg-accent-blue px-5 py-[21px] text-base leading-[1.4] font-medium whitespace-nowrap text-white transition-all hover:bg-hover-blue active:bg-active-blue tablet:w-fit"
							>
								Найти
							</button>
						</div>
					</div>
				</div>
			</div>
		</div>

		<!-- Popular Destinations -->
		<div class="mt-5 hidden items-center gap-[11px] tablet:flex">
			<p class="text-base leading-[1.2] font-medium text-white">Популярные направления</p>
			<div class="flex items-center gap-2">
				{#each popularDestinations as dest}
					<button
						type="button"
						onclick={() => handlePopularClick(dest)}
						class="rounded-full border border-white/20 px-2.5 py-1 text-sm leading-[22px] font-normal text-white transition-all hover:border-white/40 hover:bg-white/10"
					>
						{dest}
					</button>
				{/each}
			</div>
		</div>

		<!-- Benefits -->
		<div class="-mx-4 max-w-screen overflow-x-auto px-4">
			<div class="mt-12 flex gap-7 text-white tablet:gap-12.5">
				<div class="flex gap-4">
					<IconShield />
					<div class="flex w-50 flex-col">
						<h6 class="text-base">Безопасная оплата</h6>
						<p class="text-[10px]">
							Оплатите отель любой картой (VISA, MasterCard, МИР, UnionPay и др.)
						</p>
					</div>
				</div>
				<div class="flex gap-4">
					<IconWallet />
					<div class="flex w-50 flex-col">
						<h6 class="text-base">Найдётся всё!</h6>
						<p class="text-[10px]">Один поиск — 390 000+ вариантов жилья по всему миру</p>
					</div>
				</div>
				<div class="flex gap-4">
					<IconQuestionBubbles />
					<div class="flex w-50 flex-col">
						<h6 class="text-base">Гарантия лучшей цены</h6>
						<p class="text-[10px]">Мы предлагаем отели от проверенных агрегаторов без переплаты</p>
					</div>
				</div>
			</div>
		</div>
	</div>
</section>
