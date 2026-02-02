<script lang="ts">
	import type { JsonLdSchema, JsonLdPlacement } from '$lib/types/seo';

	interface Props {
		/** JSON-LD схема для рендеринга */
		schema: JsonLdSchema;
		/** Где размещать скрипт: в <head> или в <body> (inline) - временно не используется, всё в head */
		placement?: JsonLdPlacement;
	}

	let { schema, placement = 'head' }: Props = $props();

	// Автоматически добавляем @context если его нет
	const schemaWithContext = {
		'@context': 'https://schema.org',
		...schema
	};

	// Сериализуем в JSON
	const jsonLdString = JSON.stringify(schemaWithContext, null, 0);
	const scriptTag = `<script type="application/ld+json">${jsonLdString}<\/script>`;
</script>

<!-- JSON-LD всегда рендерится в <head> т.к. Svelte не позволяет условный svelte:head -->
<svelte:head>
	{@html scriptTag}
</svelte:head>



