<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import IconLocationPin from '$lib/assets/figma/icons/IconLocationPin.svelte';
	import IconQuestionBubbles from '$lib/assets/figma/icons/IconQuestionBubbles.svelte';
	import IconShield from '$lib/assets/figma/icons/IconShield.svelte';
	import IconWallet from '$lib/assets/figma/icons/IconWallet.svelte';
	import HotelsAutocomplete from '$lib/components/Hotels/HotelsAutocomplete.svelte';
	import DateInput from '$lib/components/SearchForm/DateInput.svelte';
	import { cn } from '$lib/utils';
	import { clickOutside } from '$lib/utils/clickOutside';

	interface Props {
		className?: string;
	}

	let { className }: Props = $props();

	// Search form state
	let destination = $state('');
	let cityCode = $state('');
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
		if (!cityCode) {
			console.log('[HotelsHeroSection] No city selected, cannot search');
			return;
		}
		const params = new URLSearchParams({
			city: destination,
			cityCode,
			...(checkIn && { checkin: checkIn }),
			...(checkOut && { checkout: checkOut }),
			adults: String(adults),
			children: String(children)
		});
		const url = `${resolve('/hotels/search')}?${params.toString()}`;
		console.log('[HotelsHeroSection] navigating to:', url);
		goto(url);
	}

	function handleDestinationSelect(city: { name: string; code: string; countryName: string }) {
		console.log('[HotelsHeroSection] destination selected:', city);
		destination = city.name;
		cityCode = city.code;
	}

	function handlePopularClick(dest: string) {
		destination = dest;
		cityCode = ''; // will need to search via autocomplete
	}
</script>

<section
	class={cn(
		'relative mx-auto flex w-full rounded-b-default px-4 desktop:max-w-[1200px] desktop:px-0',
		className
	)}
>
	<div class="my-10 flex h-full w-full flex-col justify-between">
		<!-- Title and Subtitle -->
		<div class="mb-7.5 text-white">
			<h1 class="mb-[15px] text-[26px] font-semibold tablet:text-[50px]">
				Найдётся жильё для каждого
			</h1>
			<p>Квартиры, отели, гостевые дома — 390 тысяч вариантов для поездок по России и зарубежью</p>
		</div>

		<!-- Search Form -->
		<div class="relative w-full">
			<div
				class="w-full rounded-default border border-gray-400 bg-white/17 p-2.5 backdrop-blur-lg tablet:p-5"
			>
				<!-- Fields row: все поля в одну строку на desktop -->
				<div class="flex w-full flex-col gap-2 desktop:flex-row">
					<!-- Destination: 357px fixed на desktop -->
					<div
						class="relative h-[65px] w-full overflow-hidden rounded-sm bg-white desktop:w-[357px] desktop:shrink-0"
					>
						<HotelsAutocomplete
							bind:value={destination}
							bind:cityCode
							placeholder="Куда хотите поехать?"
							onselect={handleDestinationSelect}
							className="h-full"
							inputClassName="h-full w-full border-2 border-transparent bg-white px-5 py-[21.5px] text-black placeholder:text-gray-500 focus:border-accent-blue focus:outline-none"
						>
							{#snippet icon()}
								<span
									class="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 text-gray-400"
								>
									<IconLocationPin />
								</span>
							{/snippet}
						</HotelsAutocomplete>
					</div>

					<!-- Dates: 376px fixed на desktop -->
					<div
						class="flex h-[65px] w-full items-center overflow-hidden rounded-sm bg-white desktop:w-[376px] desktop:shrink-0"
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

					<!-- Guests: flex-1 на desktop -->
					<div
						class="relative w-full desktop:w-auto desktop:flex-1"
						use:clickOutside={() => {
							showGuestsDropdown = false;
						}}
					>
						<button
							type="button"
							onclick={() => (showGuestsDropdown = !showGuestsDropdown)}
							class="flex h-[65px] w-full items-center rounded-sm border-2 border-transparent bg-white px-5 py-4 transition-all hover:bg-gray-100 focus:border-accent-blue focus:outline-none active:bg-gray-200"
						>
							<div class="flex items-center gap-[7px]">
								<span class="text-base font-normal whitespace-nowrap text-black">{guestsLabel}</span
								>
								<IconChevronRight
									class={cn(
										'size-6 text-accent-blue transition-transform',
										showGuestsDropdown && 'rotate-90'
									)}
									aria-hidden="true"
								/>
							</div>
						</button>
						<!-- TODO: guests dropdown (adults/children selector) -->
					</div>

					<!-- Search Button: 163px fixed на desktop -->
					<button
						onclick={handleSearch}
						class="flex h-[65px] w-full cursor-pointer items-center justify-center rounded-[9px] border border-accent-blue bg-accent-blue px-7 text-base font-medium whitespace-nowrap text-white transition-all hover:bg-hover-blue active:bg-active-blue desktop:w-[163px] desktop:shrink-0"
					>
						Найти
					</button>
				</div>

				<!-- Popular Destinations (внутри карточки, как в Figma) -->
				<div class="mt-[5px] hidden items-center gap-[15px] tablet:flex">
					{#each popularDestinations as dest (dest)}
						<button
							type="button"
							onclick={() => handlePopularClick(dest)}
							class="text-sm leading-[22px] font-normal text-white transition-opacity hover:opacity-70"
						>
							{dest}
						</button>
					{/each}
				</div>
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
