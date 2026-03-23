<script lang="ts">
	import BenefitsCard from '$lib/components/BenefitsCard.svelte';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import HotelCountryCard from '$lib/components/Hotels/HotelCountryCard.svelte';
	import HotelDestinationCard from '$lib/components/Hotels/HotelDestinationCard.svelte';
	import * as Section from '$lib/components/Section';
	import {
		hotelBlogArticles,
		hotelBlogCategories,
		hotelBookingSteps,
		hotelCountryGroups,
		hotelDestinationCards,
		hotelServiceCards
	} from '$lib/placeholder.data';

	let blogFilter = $state<string | null>(null);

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
		<div class="flex flex-col gap-2 desktop:flex-row">
			{#each hotelServiceCards as card}
				<BenefitsCard
					title={card.title}
					description={card.description}
					SvgIcon={card.icon}
					link={{ url: card.link.url, title: card.link.title }}
					className="h-60 tablet:h-[260px] desktop:h-[280px]"
				/>
			{/each}
		</div>
	</Section.Root>

	<!-- Рекомендации: Откройте для себя Россию -->
	<Section.Root aria-labelledby="title-recommendations">
		<div class="mb-5 flex flex-col gap-[13px]">
			<h2 id="title-recommendations">Откройте для себя Россию</h2>
			<p class="p3 text-gray-600">Варианты проживания на выходные</p>
		</div>
		<div class="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
			{#each hotelDestinationCards as card}
				<HotelDestinationCard
					name={card.name}
					href={card.href}
					imgSrc={card.img}
				/>
			{/each}
		</div>
	</Section.Root>

	<!-- Как забронировать -->
	<Section.Root aria-labelledby="title-how-to-book">
		<div class="mb-8 text-center">
			<h2 id="title-how-to-book">Как забронировать отель на HiTickets</h2>
		</div>
		<div class="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
			{#each hotelBookingSteps as step}
				<div
					class="flex flex-col gap-4 rounded-default bg-section-bg px-5 py-[25px] desktop:py-[30px]"
				>
					<span class="text-[32px] font-semibold leading-none text-accent-blue">{step.id}</span>
					<h5 class="text-black dark:text-white">{step.title}</h5>
					<p class="p3 text-gray-600 dark:text-gray-400">{step.description}</p>
				</div>
			{/each}
		</div>
	</Section.Root>

	<!-- Отели по странам -->
	<Section.Root aria-labelledby="title-hotels-by-country">
		<div class="mb-5 flex flex-col gap-[13px]">
			<h2 class="text-center" id="title-hotels-by-country">Откройте для себя лучшие отели</h2>
			<p class="p3 text-center text-gray-600">Выберите страну и найдите идеальное жильё</p>
		</div>
		<div class="grid grid-cols-1 gap-4 tablet:grid-cols-2 desktop:grid-cols-4">
			{#each hotelCountryGroups as country}
				<HotelCountryCard
					name={country.name}
					href={country.href}
					imgSrc={country.img}
					cities={country.cities}
				/>
			{/each}
		</div>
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
