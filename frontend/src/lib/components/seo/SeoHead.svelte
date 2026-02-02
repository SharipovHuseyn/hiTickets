<script lang="ts">
	import type { SeoMeta, PageGlobal, SchemaWithPlacement } from '$lib/types/seo';
	import { mergeSeoData, buildCanonicalUrl } from '$lib/utils/seo';
	import { page } from '$app/stores';
	import JsonLd from './JsonLd.svelte';

	interface Props {
		/** Мета-данные страницы */
		meta: Partial<SeoMeta>;
		/** Глобальные настройки SEO из CMS */
		pageGlobals?: PageGlobal;
		/** Локаль пользователя */
		locale: string;
		/** Контекст для интерполяции шаблонов {{variable}} */
		context?: Record<string, unknown>;
		/** JSON-LD схемы для добавления в head */
		schemas?: SchemaWithPlacement[];
	}

	let { meta, pageGlobals, locale, context, schemas = [] }: Props = $props();

	// Объединяем SEO данные
	const mergedSeo = $derived(mergeSeoData(meta, pageGlobals, context));

	// Канонический URL
	const canonicalUrl = $derived(
		mergedSeo.canonical || buildCanonicalUrl($page.url.pathname, $page.url.origin)
	);

	// OG Locale
	const ogLocale = $derived(locale === 'ru' ? 'ru_RU' : 'en_US');

	// Site name для OG
	const siteName = $derived(pageGlobals?.ogGlobals?.ogSiteName || 'hitickets.ru');

	// Twitter site и creator
	const twitterSite = $derived(pageGlobals?.twitterGlobals?.twitterSite);
	const twitterCreator = $derived(pageGlobals?.twitterGlobals?.twitterCreator);
</script>

<svelte:head>
	<!-- Title -->
	<title>{mergedSeo.title}</title>

	<!-- Meta Description -->
	{#if mergedSeo.description}
		<meta name="description" content={mergedSeo.description} />
	{/if}

	<!-- Canonical URL -->
	<link rel="canonical" href={canonicalUrl} />

	<!-- Robots -->
	{#if mergedSeo.robots}
		<meta name="robots" content={mergedSeo.robots} />
	{/if}

	<!-- Open Graph Tags -->
	<meta property="og:title" content={mergedSeo.title} />
	{#if mergedSeo.description}
		<meta property="og:description" content={mergedSeo.description} />
	{/if}
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:site_name" content={siteName} />
	<meta property="og:locale" content={ogLocale} />
	<meta property="og:type" content="website" />

	<!-- OG Image -->
	{#if mergedSeo.image?.url}
		<meta property="og:image" content={mergedSeo.image.url} />
		{#if mergedSeo.image.alt}
			<meta property="og:image:alt" content={mergedSeo.image.alt} />
		{/if}
		{#if mergedSeo.image.width}
			<meta property="og:image:width" content={String(mergedSeo.image.width)} />
		{/if}
		{#if mergedSeo.image.height}
			<meta property="og:image:height" content={String(mergedSeo.image.height)} />
		{/if}
	{/if}

	<!-- Twitter Card Tags -->
	<meta name="twitter:card" content={mergedSeo.twitterCard} />
	<meta name="twitter:title" content={mergedSeo.title} />
	{#if mergedSeo.description}
		<meta name="twitter:description" content={mergedSeo.description} />
	{/if}
	{#if mergedSeo.image?.url}
		<meta name="twitter:image" content={mergedSeo.image.url} />
		{#if mergedSeo.image.alt}
			<meta name="twitter:image:alt" content={mergedSeo.image.alt} />
		{/if}
	{/if}
	{#if twitterSite}
		<meta name="twitter:site" content={twitterSite} />
	{/if}
	{#if twitterCreator}
		<meta name="twitter:creator" content={twitterCreator} />
	{/if}
</svelte:head>

<!-- Render JSON-LD schemas in head -->
{#each schemas as { schema, placement = 'head' }}
	{#if placement === 'head'}
		<JsonLd {schema} {placement} />
	{/if}
{/each}
