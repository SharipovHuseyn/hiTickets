<script lang="ts">
	import { page } from '$app/state';
	import IconQuestionBubbles from '$lib/assets/figma/icons/IconQuestionBubbles.svelte';
	import IconShield from '$lib/assets/figma/icons/IconShield.svelte';
	import IconToggle from '$lib/assets/figma/icons/IconToggle.svelte';
	import IconWallet from '$lib/assets/figma/icons/IconWallet.svelte';
	import SearchFormDesktop from '$lib/components/SearchForm/SearchFormDesktop.svelte';
	import type { RoutesNavigationItem } from '$lib/server/cms/flights-types';
	import { heroSectionState } from '$lib/states/hero-section.svelte';
	import { searchFormState } from '$lib/states/search-form.svelte';
	import type { UserGeo } from '$lib/types';
	import { cn } from '$lib/utils';

	interface Props {
		className?: string;
		title?: string;
		subtitle?: string;
	}

	let { className, title, subtitle }: Props = $props();

	// Инициализируем searchFormState данными с сервера
	$effect(() => {
		const formData = page.data.searchFormData;
		const userGeo = page.data.userGeo as UserGeo;

		// Инициализировать from из searchFormData или userGeo
		if (formData?.from) {
			searchFormState.from = formData.from;
		} else if (userGeo?.iataCode && !searchFormState.from) {
			// Если нет searchFormData.from, использовать userGeo
			searchFormState.from = {
				name: userGeo.city || userGeo.iataCode,
				iataCode: userGeo.iataCode
			};
		}

		// Инициализировать to из searchFormData
		if (formData?.to) {
			searchFormState.to = formData.to;
		}
	});

	let selectedPopularRoute = $state<RoutesNavigationItem | null>(null);

	function handlePopularRouteClick(route: RoutesNavigationItem) {
		console.log('Popular route clicked:', route);
		if (!selectedPopularRoute || !selectedPopularRoute.destination || !selectedPopularRoute.origin)
			return;
		searchFormState.from = {
			name: selectedPopularRoute.origin.name ?? '',
			iataCode: selectedPopularRoute.origin.iataCode ?? ''
		};
		searchFormState.to = {
			name: selectedPopularRoute.destination.name ?? '',
			iataCode: selectedPopularRoute.destination.iataCode ?? ''
		};
	}
</script>

<section
	class={cn(
		'relative mx-auto flex w-full rounded-b-default px-4 desktop:max-w-[1200px]',
		className
	)}
>
	<div class="my-10 flex h-full flex-col justify-between">
		<!-- Title and SubTitle -->
		<div class="mb-7.5 text-white">
			<h1 class="mb-[15px] text-[26px] font-semibold tablet:text-[50px]">
				{title || 'Популярные направления для авиаперелётов'}
			</h1>
			<p>
				{subtitle ||
					'Выбирайте направление — мы покажем авиабилеты всех авиакомпаний. Найдите выгодный рейс за пару секунд. Укажите дату вылета и смотрите, где дешевле!'}
			</p>
		</div>

		<!-- Search Form -->
		<SearchFormDesktop />

		<!-- Popular Routes and Aviasales Toggle -->
		<div class="mt-5 flex w-full items-center justify-between">
			<!-- Popular Routes -->
			<div class="hidden items-center gap-[11px] tablet:flex">
				<p class="text-base leading-[1.2] font-medium text-white">Часто ищут</p>
				<div class="flex items-center gap-2">
					{#each heroSectionState.popularRoutes.slice(0, 3) as route, i (i)}
						<button
							type="button"
							onclick={() => handlePopularRouteClick(route)}
							class="rounded-full border border-white/20 px-2.5 py-1 text-sm leading-[22px] font-normal text-white transition-all hover:border-white/40 hover:bg-white/10"
						>
							{route.origin.name} - {route.destination.name}
						</button>
					{/each}
				</div>
			</div>

			<!-- Aviasales Toggle -->
			<div class="flex items-center gap-3">
				<button
					type="button"
					id="aviasales-toggle"
					onclick={() => (searchFormState.checkOnAviasales = !searchFormState.checkOnAviasales)}
					class="flex items-center gap-3 transition-opacity hover:opacity-80"
					aria-label="Проверить на Aviasales"
				>
					<IconToggle
						className="h-[25px] w-12 tablet:h-[18px] tablet:w-[34px]"
						active={searchFormState.checkOnAviasales}
					/>
				</button>
				<label for="aviasales-toggle" class="text-sm text-white md:text-base"
					>Проверить на Aviasales</label
				>
			</div>
		</div>
		<!-- benefits -->
		<div class="-mx-4 max-w-screen overflow-x-auto px-4">
			<div class="mt-12 flex gap-7 text-white tablet:gap-12.5">
				<div class="flex gap-4">
					<IconShield />
					<div class="flex w-50 flex-col">
						<h6 class="text-base">Безопасная оплата</h6>
						<p class="text-[10px]">
							Оплатите билет любой картой (VISA, MasterCard, МИР, UnionPay и др.)
						</p>
					</div>
				</div>
				<div class="flex gap-4">
					<IconWallet />
					<div class="flex w-50 flex-col">
						<h6 class="text-base">Найдётся все!</h6>
						<p class="text-[10px]">Один поиск — 2000+ предложений от всех авиакомпаний</p>
					</div>
				</div>
				<div class="flex gap-4">
					<IconQuestionBubbles />
					<div class="flex w-50 flex-col">
						<h6 class="text-base">Гарантия лучшей цены</h6>
						<p class="text-[10px]">Мы предлагаем авиабилеты от 764 агенств</p>
					</div>
				</div>
			</div>
		</div>
	</div>
</section>
