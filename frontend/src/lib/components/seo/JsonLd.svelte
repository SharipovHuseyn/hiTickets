<script lang="ts">
	/* eslint-disable svelte/no-at-html-tags -- JSON-LD structured data is serialized internally, not from user input */
	import type { JsonLdSchema, JsonLdPlacement } from '$lib/types/seo';

	interface Props {
		/** JSON-LD схема для рендеринга */
		schema: JsonLdSchema;
		/** Где размещать скрипт: в <head> или в <body> (inline) - временно не используется, всё в head */
		placement?: JsonLdPlacement;
	}

	let { schema, placement = 'head' }: Props = $props();

	// Явно ветвим схему, чтобы избежать дублирования ключа `@context` в типах
	const schemaWithContext =
		schema['@context'] === 'https://schema.org'
			? schema
			: ({
					...schema,
					'@context': 'https://schema.org'
				} satisfies JsonLdSchema);

	// Сериализуем в JSON
	const jsonLdString = JSON.stringify(schemaWithContext, null, 0);
	const scriptTag = `<script type="application/ld+json">${jsonLdString}<\/script>`;
</script>

<!-- JSON-LD всегда рендерится в <head> т.к. Svelte не позволяет условный svelte:head -->
<svelte:head>
	{@html scriptTag}
</svelte:head>
