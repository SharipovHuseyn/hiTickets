<script lang="ts">
	import BenefitsCard from '$lib/components/BenefitsCard.svelte';
	import IconArrowTopRight from '$lib/components/icons/IconArrowTopRight.svelte';
	import { slide } from 'svelte/transition';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import HotelCountryCard from '$lib/components/Hotels/HotelCountryCard.svelte';
	import HotelDestinationCard from '$lib/components/Hotels/HotelDestinationCard.svelte';
	import * as Section from '$lib/components/Section';
	import ScrollRow from '$lib/components/ScrollRow.svelte';
	import HotelCard from '$lib/components/Hotels/HotelCard.svelte';
	import {
		hotelBlogArticles,
		hotelBlogCategories,
		hotelBookingSteps,
		hotelCountryGroups,
		hotelDestinationCards,
		hotelServiceCards,
		hotelPopularCities,
		hotelPopularByCity
	} from '$lib/placeholder.data';

	let activeCity = $state('Москва');

	let blogFilter = $state<string | null>(null);
	let openStep = $state<number | null>(0);

	const filteredArticles = $derived(
		blogFilter ? hotelBlogArticles.filter((a) => a.category === blogFilter) : hotelBlogArticles
	);
</script>

<main
	class="mx-auto flex flex-col space-y-20 px-4 pt-12 tablet:space-y-13.75 tablet:px-5 desktop:px-0 desktop:pt-20"
>
	<!-- О сервисе -->
	<Section.Root aria-labelledby="title-service">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-service">Отели в любой точке мира — быстро и без переплат</h2>
			<p>Умный сервис для бронирования отелей</p>
		</div>
		<div class="flex flex-row gap-2 overflow-x-auto desktop:flex-row" style="scrollbar-width: none">
			{#each hotelServiceCards as card}
				<BenefitsCard
					title={card.title}
					description={card.description}
					SvgIcon={card.icon}
					link={{ url: card.link.url, title: card.link.title }}
					className="h-[306px] w-[288px] shrink-0 tablet:h-[306px] desktop:h-[306px] desktop:w-[288px] pb-[120px]"
				/>
			{/each}
		</div>
	</Section.Root>

	<!-- Рекомендации: Откройте для себя Россию -->
	<Section.Root aria-labelledby="title-recommendations">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-recommendations">Откройте для себя Россию</h2>
			<p>Варианты проживания на выходные</p>
		</div>
		<ScrollRow>
			{#each hotelDestinationCards as card}
				<HotelDestinationCard
					name={card.name}
					href={card.href}
					imgSrc={card.img}
					className="h-[405px] w-[288px] shrink-0 tablet:h-[405px]"
				/>
			{/each}
		</ScrollRow>
	</Section.Root>

	<!-- Как забронировать -->
	<Section.Root aria-labelledby="title-how-to-book">
		<div class="mb-8 text-center">
			<h2 id="title-how-to-book">Как забронировать отель на HiTickets</h2>
		</div>

		<!-- Мобильный аккордеон -->
		<div class="flex flex-col gap-2 tablet:hidden">
			{#each hotelBookingSteps as step, i}
				{@const isOpen = openStep === i}
				<div class="rounded-[13px] bg-section-bg px-[23px] py-4">
					<button
						class="flex w-full items-center gap-4"
						onclick={() => openStep = isOpen ? null : i}
						aria-expanded={isOpen}
					>
						<span
							class="flex h-[38px] w-[43px] shrink-0 items-center justify-center rounded-[13px] border-2 text-base font-semibold transition-colors duration-200"
								class:border-accent-blue={true}
							class:text-accent-blue={true}
						>{step.id}</span>
						<p class="flex-1 text-left text-[17px] font-semibold leading-[1.2]" class:text-accent-blue={isOpen}>{step.title}</p>
						<svg width="20" height="20" viewBox="0 0 20 20" fill="none" class="shrink-0 transition-transform duration-200" class:rotate-180={isOpen}>
							<path d="M5 7.5L10 12.5L15 7.5" stroke={isOpen ? '#1A63FF' : '#D9D9D9'} stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
						</svg>
					</button>
					{#if isOpen}
						<div class="mt-3 flex flex-col gap-3" transition:slide={{ duration: 250 }}>
							<p class="p3 text-gray-600">{step.description}</p>
							{#if step.link}
								<a href={step.link.url} class="flex items-center gap-2.5 text-sm font-medium text-accent-blue">
									{step.link.title}<IconArrowTopRight />
								</a>
							{/if}
						</div>
					{/if}
				</div>
			{/each}
		</div>

		<!-- Десктоп карточки -->
		<div class="hidden grid-cols-2 gap-4 tablet:grid desktop:grid-cols-4">
			{#each hotelBookingSteps as step}
				<div
					class="group flex flex-col rounded-[13px] bg-section-bg p-[23px] transition-all duration-300 hover:translate-y-5 hover:bg-accent-blue"
				>
					<span
						class="flex h-[38px] w-[43px] shrink-0 items-center justify-center rounded-[13px] border-2 border-accent-blue text-base font-semibold text-accent-blue transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-accent-blue"
					>{step.id}</span>
					<p class="mt-[31px] text-[25px] font-semibold leading-[1.2] text-black transition-colors duration-300 group-hover:text-white dark:text-white">{step.title}</p>
					<p class="p3 mt-[15px] text-gray-600 transition-colors duration-300 group-hover:text-white dark:text-gray-400">{step.description}</p>
					{#if step.link}
						<a
							href={step.link.url}
							class="mt-[23px] flex items-center gap-2.5 text-sm font-medium text-accent-blue transition-colors duration-300 group-hover:text-white"
						>{step.link.title}<IconArrowTopRight class="transition-colors duration-300 group-hover:[&_path]:fill-white" /></a>
					{/if}
				</div>
			{/each}
		</div>
	</Section.Root>

	<!-- Отели по странам -->
	<Section.Root aria-labelledby="title-hotels-by-country">
		<div class="mb-5 flex flex-col gap-[13px]">
			<h2 class="text-center" id="title-hotels-by-country">Откройте для себя лучшие отели</h2>
			<p class="p3 text-center">Ищите по странам и планируйте своё идеальное путешествие</p>
		</div>
		<ScrollRow>
			{#each hotelCountryGroups as country}
				<HotelCountryCard
					name={country.name}
					href={country.href}
					imgSrc={country.img}
					cities={country.cities}
					className="w-[288px] shrink-0"
				/>
			{/each}
		</ScrollRow>
	</Section.Root>

	<!-- Популярные отели -->
	<Section.Root aria-labelledby="title-popular-hotels">
		<div class="mb-5 flex flex-col gap-[13px] text-center">
			<h2 id="title-popular-hotels">
				Популярные отели <span class="text-accent-blue">в России</span>
			</h2>
		</div>

		<!-- Фильтр по городам -->
		<div class="mb-5 flex w-full gap-[11px] overflow-x-auto tablet:justify-center" style="scrollbar-width: none">
			{#each hotelPopularCities as city}
				<FilterCategoryButton
					onclick={() => (activeCity = city)}
					selected={activeCity === city}
				>
					{city}
				</FilterCategoryButton>
			{/each}
		</div>

		<!-- Карточки -->
		<ScrollRow>
			{#each hotelPopularByCity[activeCity] ?? [] as hotel}
				<HotelCard
					name={hotel.name}
					href={hotel.href}
					location={hotel.location}
					stars={hotel.stars}
					rating={hotel.rating}
					ratingLabel={hotel.ratingLabel}
					reviews={hotel.reviews}
					amenities={hotel.amenities}
					price={hotel.price}
					images={hotel.images}
				/>
			{/each}
		</ScrollRow>
	</Section.Root>

	<!-- Журнал путешествий -->
	<Section.Root aria-labelledby="title-blog">
		<h2 class="mb-[15px]" id="title-blog">Журнал путешествий</h2>
		<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
			{#each hotelBlogCategories as category}
				<FilterCategoryButton
					onclick={() => (blogFilter = blogFilter === category ? null : category)}
					selected={blogFilter === category}
				>
					{category}
				</FilterCategoryButton>
			{/each}
		</div>
		<div class="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
			{#each filteredArticles as article}
				<a
					href={article.href}
					class="group flex flex-col overflow-hidden rounded-default bg-white"
				>
					<div class="relative h-[180px] overflow-hidden bg-gray-200">
						<img
							src={article.img}
							alt={article.title}
							class="transition-default h-full w-full object-cover group-hover:scale-105"
						/>
					</div>
					<div class="flex flex-col gap-2 p-4">
						<span class="p3 text-accent-blue">{article.category}</span>
						<h5 class="text-sm font-medium leading-snug text-black group-hover:text-accent-blue dark:text-white">
							{article.title}
						</h5>
					</div>
				</a>
			{/each}
		</div>
	</Section.Root>
</main>
