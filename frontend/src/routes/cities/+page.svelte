<script lang="ts">
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import CitiyCard from '$lib/components/MicroCards/CityCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import { buildBreadcrumbSchema, buildItemListSchema } from '$lib/utils/schema-builders';
	import { filterAndSearch } from '$lib/helpers';
	import { seoDataAirports } from '$lib/placeholder.data';
	import { page } from '$app/state';
	import type { City, Country, Media } from '$lib/server/cms/payload-types';
	import type { PageData } from './$types';
	import { mediaUrlBuilder } from '$lib/utils';

	const { data }: { data: PageData } = $props();

	let searchValue = $state<string>('');
	let selectedChar = $state<string>('А');
	let visibleCount = $state<number>(12);

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты', path: '/flights' },
				{ name: 'Города' }
			],
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	const itemListSchema = $derived(
		buildItemListSchema(
			data.slugs.docs.map((city) => ({
				name: city.name,
				slug: city.slug
			})),
			'Города мира',
			'/cities',
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	let filteredCities = $derived.by<City[] | undefined>(() => {
		const cities = data.slugs.docs as City[];
		if (!cities) return;
		return filterAndSearch<City>(cities, selectedChar, searchValue);
	});

	function isMedia(value: unknown): value is Media {
		return typeof value === 'object' && value !== null && 'prefix' in value && 'filename' in value;
	}

	const seoImageSource = data.pageData?.seoBlock?.Image?.src;
	const seoImage = isMedia(seoImageSource) ? seoImageSource : null;

	const seoBlock = {
		title: data.pageData?.seoBlock?.title ?? 'Ошибка при загрузке данных',
		content:
			typeof data.pageData?.seoBlock?.text === 'string'
				? data.pageData.seoBlock.text
				: 'Ошибка при загрузке данных',
		imgUrl:
			seoImage?.prefix && seoImage.filename
				? mediaUrlBuilder(seoImage.prefix, seoImage.filename)
				: seoDataAirports.imgUrl,
		imgAlt: data.pageData?.seoBlock?.Image?.alt ?? seoDataAirports.imgAlt
	};
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Все города мира',
		description:
			data.pageData?.meta?.description ||
			'Выберите город через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты',
		robots: data.pageData?.meta?.robots ?? undefined
	}}
	siteGlobals={data.siteGlobals}
	locale={data.userPrefs?.locale || 'ru'}
	schemas={[{ schema: breadcrumbSchema }, { schema: itemListSchema }]}
/>

<svelte:boundary>
	{#snippet onerror(error)}
		<BoundaryError {error} />
	{/snippet}
	<MainRoot>
		<Section.TitleGroup title="Все города мира" fontSize="large" />
		<Section.Root className="flex flex-col gap-6.25">
			<SearchSimple
				placeholder={'Укажите город'}
				bind:value={searchValue}
				onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
			></SearchSimple>
			<AlphabetFilter
				bind:selectedValue={selectedChar}
				values={data.slugs.docs.map((doc) => doc.name)}
				onClick={() => ((searchValue = ''), (visibleCount = 12))}
			></AlphabetFilter>
			<MicroCardsGrid>
				{#if filteredCities}
					{#each filteredCities.slice(0, visibleCount) as city (city.id)}
						{@const countryData = city.country as Country}
						<CitiyCard
							href={`/cities/${city.slug}/flights`}
							city={city.name}
							country={countryData.name ?? ''}
						/>
					{/each}
				{/if}
			</MicroCardsGrid>
			{#if filteredCities && filteredCities.length > visibleCount}
				<GhostButton className="self-center" onClick={() => (visibleCount += 12)}
					>Показать еще</GhostButton
				>
			{/if}
		</Section.Root>
		<Section.Root>
			<PictureSeoBlock
				title={seoBlock.title}
				content={seoBlock.content}
				imgUrl={seoBlock.imgUrl}
				imgAlt={seoBlock.imgAlt ?? undefined}
			></PictureSeoBlock>
		</Section.Root>
		<Section.Root>
			<FlightsNavigationBlock navigationData={data.flightNavigation} />
		</Section.Root>
		<Section.Root className="mb-6.75">
			<Breadcrumbs
				items={[
					{ label: 'Главная', href: '/flights', current: false },
					{ label: 'Аэропорты', href: '/', current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
