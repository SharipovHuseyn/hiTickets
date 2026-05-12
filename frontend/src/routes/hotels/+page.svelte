<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Pathname } from '$app/types';
	import { SeoHead } from '$lib/components/seo';
	import BenefitsCard from '$lib/components/BenefitsCard.svelte';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import ChipRow from '$lib/components/ChipRow.svelte';
	import HotelCountryCard from '$lib/components/Hotels/HotelCountryCard.svelte';
	import HotelDestinationCard from '$lib/components/Hotels/HotelDestinationCard.svelte';
	import * as Section from '$lib/components/Section';
	import * as Sections from '$lib/components/PremadeSections';
	import ScrollRow from '$lib/components/ScrollRow.svelte';
	import HotelCard from '$lib/components/Hotels/HotelCard.svelte';
	import HotelReviewCard from '$lib/components/Hotels/HotelReviewCard.svelte';
	import HotelsNavigationBlock from '$lib/components/Hotels/HotelsNavigationBlock.svelte';
	import BookingStepCard from '$lib/components/Hotels/BookingStepCard.svelte';
	import BlogArticleCard from '$lib/components/BlogArticleCard.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import SubscriptionBanner from '$lib/components/SubscriptionBanner.svelte';
	import MainPageSeoBlock from '$lib/components/MainPageSeoBlock.svelte';
	import { buildBreadcrumbSchema } from '$lib/utils/schema-builders';
	import { getHotelDestinationImage } from '$lib/utils/hotel-destination-image';
	import type { PageData } from './$types';
	import {
		hotelBlogArticles,
		hotelBlogCategories,
		hotelBookingSteps,
		hotelServiceCards,
		hotelSeoBlock,
		hotelFaq,
		hotelNavigationData
	} from '$lib/placeholder.data';

	let { data }: { data: PageData } = $props();

	const hotelsPageData = $derived(data.hotelsPageData);
	const hotelsPageError = $derived(data.hotelsPageError);
	const pageData = $derived(data.pageData);

	const discoverCountry = $derived(hotelsPageData?.discoverCountry ?? null);
	const bestHotelDestinations = $derived(hotelsPageData?.bestHotelDestinations ?? []);
	const popularHotelsByCity = $derived(hotelsPageData?.popularHotelsByCity ?? []);
	const hotelReviews = $derived(hotelsPageData?.hotelReviews ?? []);

	const discoverCountryName = $derived(discoverCountry?.name ?? data.country);
	const popularCountryName = $derived(discoverCountry?.name ?? data.country);
	const popularHotelsErrorMessage = $derived(
		hotelsPageError?.code === 'NOT_FOUND' ? hotelsPageError.message : null
	);

	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[{ name: 'Главная', path: '/' }, { name: 'Отели' }],
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);
	function getDefaultStayDates() {
		const checkin = new Date();
		checkin.setDate(checkin.getDate() + 1);

		const checkout = new Date(checkin);
		checkout.setDate(checkout.getDate() + 1);

		return {
			checkin: checkin.toISOString().slice(0, 10),
			checkout: checkout.toISOString().slice(0, 10)
		};
	}

	function buildSearchHref({
		label,
		kind,
		regionId,
		hid
	}: {
		label: string;
		kind: 'region' | 'hotel';
		regionId?: number | null;
		hid?: number | null;
	}): string {
		const identifier = kind === 'hotel' ? hid : regionId;
		if (!identifier) {
			return resolve('/hotels/search') as string;
		}

		const { checkin, checkout } = getDefaultStayDates();
		const params = new URLSearchParams({
			city: label,
			kind,
			checkin,
			checkout,
			adults: '2',
			children: '0'
		});

		if (kind === 'hotel') {
			params.set('hid', String(identifier));
		} else {
			params.set('regionId', String(identifier));
		}

		return `${resolve('/hotels/search') as string}?${params.toString()}`;
	}

	function resolvePopularHotelImages(images: string[], primaryPhoto: string | null): string[] {
		if (images.length > 0) return images;
		if (primaryPhoto) return [primaryPhoto];
		return ['/country-placeholder.png'];
	}

	const destinationCards = $derived(
		(discoverCountry?.cities ?? []).map((city) => ({
			name: city.name,
			href: buildSearchHref({
				label: city.name,
				kind: 'region',
				regionId: city.etgRegionId
			}),
			img: getHotelDestinationImage(city.name)
		}))
	);

	const countryGroups = $derived(
		bestHotelDestinations.map((country) => ({
			name: country.name,
			href: buildSearchHref({
				label: country.name,
				kind: 'region',
				regionId: country.etgRegionId
			}),
			img: getHotelDestinationImage(country.name),
			cities: country.cities.map((city) => ({
				name: city.name,
				href: buildSearchHref({
					label: city.name,
					kind: 'region',
					regionId: city.etgRegionId
				})
			}))
		}))
	);

	const popularCities = $derived(popularHotelsByCity.map((group) => group.cityName));

	const popularByCity = $derived(
		Object.fromEntries(
			popularHotelsByCity.map((group) => [
				group.cityName,
				group.hotels.map((hotel) => ({
					id: String(hotel.hid),
					name: hotel.hotel_info.name ?? 'Отель',
					href: buildSearchHref({
						label: hotel.hotel_info.name ?? 'Отель',
						kind: 'hotel',
						hid: hotel.hid
					}),
					location: `${group.cityName}, ${group.countryName}`,
					stars: hotel.hotel_info.starRating ?? 0,
					rating: hotel.reviews.averageRating ?? 0,
					ratingLabel: hotel.reviews.reviewTitle ?? 'Без оценки',
					reviews: hotel.reviews.reviewCount !== null ? `${hotel.reviews.reviewCount} отзывов` : '',
					amenities: hotel.hotel_info.amenities,
					price: hotel.pricePerNight?.value ?? 0,
					images: resolvePopularHotelImages(hotel.hotel_info.images, hotel.hotel_info.primaryPhoto)
				}))
			])
		)
	);

	const reviewCards = $derived(
		hotelReviews.map((review) => ({
			id: String(review.hid),
			hotelName: review.hotelName ?? 'Отель',
			hotelHref: buildSearchHref({
				label: review.hotelName ?? 'Отель',
				kind: 'hotel',
				hid: review.hid
			}),
			hotelImg: '/country-placeholder.png',
			location: discoverCountryName,
			rating: review.rating ?? 0,
			ratingLabel: review.reviewTitle ?? 'Без оценки',
			reviews: review.reviewCount !== null ? `${review.reviewCount} отзывов` : '',
			reviewerLabel: review.author ?? 'Гость',
			reviewStars: Math.max(1, Math.min(5, Math.round((review.rating ?? 0) / 2))),
			reviewText: review.text ?? 'Отзыв отсутствует'
		}))
	);

	let activeCity = $state('');

	let blogFilter = $state<string | null>('Отели');
	let openStep = $state<number | null>(0);

	$effect(() => {
		const nextActiveCity = popularCities.includes(activeCity)
			? activeCity
			: (popularCities[0] ?? '');
		if (activeCity !== nextActiveCity) {
			activeCity = nextActiveCity;
		}
	});

	const filteredArticles = $derived(
		blogFilter ? hotelBlogArticles.filter((a) => a.category === blogFilter) : hotelBlogArticles
	);
</script>

<SeoHead
	meta={{
		title: pageData?.meta?.title || 'Отели',
		description: pageData?.meta?.description || 'Отели по всему миру',
		robots: pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.userPrefs?.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }]}
/>

<main
	class="mx-auto flex flex-col space-y-[55px] px-4 pt-12 tablet:px-5 desktop:space-y-20 desktop:px-0 desktop:pt-20"
>
	<!-- О сервисе -->
	<Section.Root aria-labelledby="title-service">
		<div class="mb-6.25 flex flex-col gap-3.25 text-center">
			<h2 id="title-service">Отели в любой точке мира — быстро и без переплат</h2>
			<p>Умный сервис для бронирования отелей</p>
		</div>
		<ScrollRow>
			{#each hotelServiceCards as card (card.title)}
				<BenefitsCard
					title={card.title}
					description={card.description}
					SvgIcon={card.icon}
					link={{ href: card.link.url, title: card.link.title }}
					className="h-[306px] w-[288px] shrink-0 pb-[120px] desktop:h-[306px]"
				/>
			{/each}
		</ScrollRow>
	</Section.Root>

	<!-- Рекомендации: Откройте для себя Россию -->
	<Section.Root aria-labelledby="title-recommendations">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-recommendations">Откройте для себя {discoverCountryName}</h2>
			<p>Варианты проживания на выходные</p>
		</div>
		<ScrollRow>
			{#each destinationCards as card (`${card.name}-${card.href}`)}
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
			{#each hotelBookingSteps as step, i (step.id)}
				<BookingStepCard
					id={step.id}
					title={step.title}
					description={step.description}
					link={step.link ?? undefined}
					variant="mobile"
					open={openStep === i}
					ontoggle={() => (openStep = openStep === i ? null : i)}
				/>
			{/each}
		</div>

		<!-- Десктоп карточки -->
		<div class="hidden grid-cols-2 gap-4 tablet:grid desktop:grid-cols-4">
			{#each hotelBookingSteps as step (step.id)}
				<BookingStepCard
					id={step.id}
					title={step.title}
					description={step.description}
					link={step.link ?? undefined}
					variant="desktop"
				/>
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
			{#each countryGroups as country (`${country.name}-${country.href}`)}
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
				Популярные отели <span class="text-accent-blue">в {popularCountryName}</span>
			</h2>
		</div>

		<!-- Фильтр по городам -->
		{#if popularHotelsErrorMessage}
			<p class="mb-3 text-center text-gray-500">{popularHotelsErrorMessage}</p>
		{:else}
			<ChipRow class="mb-5 tablet:justify-center">
				{#each popularCities as city, index (`${city}-${index}`)}
					<FilterCategoryButton onclick={() => (activeCity = city)} selected={activeCity === city}>
						{city}
					</FilterCategoryButton>
				{/each}
			</ChipRow>

			<ScrollRow>
				{#each popularByCity[activeCity] ?? [] as hotel (hotel.id)}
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
		{/if}
	</Section.Root>

	<!-- Отзывы об отелях -->
	<Section.Root aria-labelledby="title-reviews">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-reviews">Отзывы об отелях</h2>
			<p>Положительные отзывы говорят сами за себя</p>
		</div>
		<ScrollRow>
			{#each reviewCards as review (review.id)}
				<HotelReviewCard
					hotelName={review.hotelName}
					hotelHref={review.hotelHref}
					hotelImg={review.hotelImg}
					location={review.location}
					rating={review.rating}
					ratingLabel={review.ratingLabel}
					reviews={review.reviews}
					reviewerLabel={review.reviewerLabel}
					reviewStars={review.reviewStars}
					reviewText={review.reviewText}
				/>
			{/each}
		</ScrollRow>
	</Section.Root>

	<!-- Подписка -->
	<Section.Root>
		<SubscriptionBanner />
	</Section.Root>

	<!-- Журнал путешествий -->
	<Section.Root aria-labelledby="title-blog">
		<div class="mb-[25px] flex flex-col items-center gap-[25px]">
			<h2 id="title-blog" class="text-center">Журнал путешествий</h2>
			<ChipRow class="tablet:justify-center">
				{#each hotelBlogCategories as category (category)}
					<FilterCategoryButton
						onclick={() => (blogFilter = blogFilter === category ? null : category)}
						selected={blogFilter === category}
					>
						{category}
					</FilterCategoryButton>
				{/each}
			</ChipRow>
		</div>

		<ScrollRow>
			{#each filteredArticles as article (article.title)}
				<BlogArticleCard
					href={article.href as any}
					img={article.img}
					title={article.title}
					date={article.date}
					views={article.views}
					comments={article.comments}
				/>
			{/each}
		</ScrollRow>

		<div class="mt-[25px] flex justify-center">
			<a
				href={resolve('/blog')}
				class="p3 flex items-center justify-center rounded-[13px] border border-accent-blue px-[18px] py-[9px] font-medium text-accent-blue transition-colors hover:bg-selected-blue"
			>
				Перейти в журнал
			</a>
		</div>
	</Section.Root>

	<!-- SEO-блок -->
	<Section.Root>
		<MainPageSeoBlock
			title={(pageData?.heroTitle as string | undefined) ?? hotelSeoBlock.title}
			subTitle={(pageData?.heroDescription as string | undefined) ?? hotelSeoBlock.subTitle}
			content={(pageData?.seoText as string | undefined) ?? hotelSeoBlock.content}
		/>
	</Section.Root>

	<!-- ЧаВо -->
	<Sections.Faq qa={hotelFaq} sectionId="hotel-faq" />

	<!-- Навигация по Отелям -->
	<Section.Root>
		<HotelsNavigationBlock
			sections={hotelNavigationData.map((section) => ({
				title: section.title,
				twoColumns: section.twoColumns,
				items: section.items.map((item) => ({
					title: item.title,
					url: item.url as any
				}))
			}))}
		/>
	</Section.Root>

	<!-- Breadcrumbs -->
	<Section.Root className="mt-[27px]! mb-6.75">
		<Breadcrumbs
			items={[
				{ label: 'Главная', href: '/', current: false },
				{ label: 'Отели', href: '/hotels', current: true }
			]}
		/>
	</Section.Root>
</main>
