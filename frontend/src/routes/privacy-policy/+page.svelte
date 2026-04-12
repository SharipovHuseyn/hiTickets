<script lang="ts">
	/* eslint-disable svelte/no-at-html-tags -- page content is from trusted CMS source */
	import type { PageProps } from './$types';
	import * as Section from '$lib/components/Section';

	const { data }: PageProps = $props();
</script>

<Section.Root
	className="py-8 [&>h1]:mb-6 [&>h2]:mt-8 [&>h2]:mb-4 prose dark:prose-invert max-w-none"
>
	<h1>{data.title}</h1>
	{#if data.content}
		{@html data.content}
	{:else}
		<p>Политика конфиденциальности не найдена</p>
	{/if}
</Section.Root>
