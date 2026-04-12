<script lang="ts">
	import { page } from '$app/state';
	import AlphabetFilter from '$lib/components/AlphabetSearch/AlphabetFilter.svelte';
	import BoundaryError from '$lib/components/BoundaryError.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import GhostButton from '$lib/components/GhostButton.svelte';
	import MainRoot from '$lib/components/MainRoot.svelte';
	import CountryCard from '$lib/components/MicroCards/CountryCard.svelte';
	import MicroCardsGrid from '$lib/components/MicroCards/MicroCardsGrid.svelte';
	import PictureSeoBlock from '$lib/components/PictureSeoBlock.svelte';
	import SearchSimple from '$lib/components/SearchFormSimple/SearchSimple.svelte';
	import * as Section from '$lib/components/Section';
	import { SeoHead } from '$lib/components/seo';
	import Breadcrumbs from '$lib/components/ui/Breadcrumbs.svelte';
	import { filterAndSearch } from '$lib/helpers';
	import type { Country, Media } from '$lib/server/cms/payload-types';
	import { mediaUrlBuilder } from '$lib/utils';
	import { buildBreadcrumbSchema, buildItemListSchema } from '$lib/utils/schema-builders';
	import type { PageData } from './$types';

	const { data }: { data: PageData } = $props();

	let selectedChar = $state<string>('А');
	let searchValue = $state<string>('');
	let visibleCount = $state<number>(12);

	// SEO schemas
	const breadcrumbSchema = $derived(
		buildBreadcrumbSchema(
			[
				{ name: 'Главная', path: '/' },
				{ name: 'Авиабилеты', path: '/flights' },
				{ name: 'Страны' }
			],
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	const itemListSchema = $derived(
		buildItemListSchema(
			data.slugs.docs.map((country) => ({
				name: country.name,
				slug: country.slug
			})),
			'Страны мира',
			'/countries',
			page.url.origin,
			data.userPrefs?.locale || 'ru'
		)
	);

	let filteredCountries = $derived.by<Country[] | undefined>(() => {
		const countries = data.slugs.docs as Country[];
		if (!countries) return;
		return filterAndSearch<Country>(countries, selectedChar, searchValue);
	});

	function isMedia(value: unknown): value is Media {
		return typeof value === 'object' && value !== null && 'prefix' in value && 'filename' in value;
	}

	const seoImageSource = data.pageData?.seoBlock?.Image?.src;
	const seoImage = isMedia(seoImageSource) ? seoImageSource : null;

	const seoBlock = $derived({
		title: data.pageData?.seoBlock?.title ?? 'Ошибка при загрузке данных',
		content:
			typeof data.pageData?.seoBlock?.text === 'string'
				? data.pageData.seoBlock.text
				: 'Ошибка при загрузке данных',
		imgUrl:
			seoImage?.prefix && seoImage.filename
				? mediaUrlBuilder(seoImage.prefix, seoImage.filename)
				: '',
		imgAlt: data.pageData?.seoBlock?.Image?.alt ?? undefined
	});
</script>

<SeoHead
	meta={{
		title: data.pageData?.meta?.title || 'Все страны мира',
		description:
			data.pageData?.meta?.description ||
			'Выберите страну через поиск или с помощью сортировки, чтобы увидеть цены на авиабилеты в популярные города',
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
		<Section.TitleGroup title="Все страны мира" fontSize="large" />
		<Section.Root className="flex flex-col gap-6.25">
			<SearchSimple
				placeholder={'Укажите страну'}
				bind:value={searchValue}
				onKeyDown={() => ((selectedChar = ''), (visibleCount = 12))}
			></SearchSimple>
			<AlphabetFilter
				bind:selectedValue={selectedChar}
				values={data.slugs.docs.map((doc) => doc.name)}
				onClick={() => ((searchValue = ''), (visibleCount = 12))}
			></AlphabetFilter>
			<MicroCardsGrid>
				{#if filteredCountries}
					{#each filteredCountries.slice(0, visibleCount) as country (country.id)}
						<CountryCard href={`/countries/${country.slug}/flights`} countryName={country.name} />
					{/each}
				{/if}
			</MicroCardsGrid>
			{#if filteredCountries && filteredCountries.length > visibleCount}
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
					{ label: 'Страны', href: '/', current: true }
				]}
			/>
		</Section.Root>
	</MainRoot>
</svelte:boundary>
