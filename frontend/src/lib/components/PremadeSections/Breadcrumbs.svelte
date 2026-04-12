<script lang="ts">
	import * as Section from '$lib/components/Section';
	import type { BreadcrumbItem } from '$lib/types/ui-types';
	import IconChevronRight from '$lib/assets/figma/icons/IconChevronRight.svelte';
	import { resolve } from '$app/paths';

	interface Props {
		items: BreadcrumbItem[];
		separator?: string;
		className?: string;
	}

	let { items, separator = '/', className }: Props = $props();
</script>

<Section.Root className="mb-6.75">
	<nav aria-label="Хлебные крошки" class={className}>
		<ol class="flex items-center gap-2">
			{#each items as item, index (index)}
				<li class="flex items-center gap-2">
					{#if item.current || !item.href}
						<span aria-current="page" class="text-gray-500">{item.label}</span>
					{:else}
						<a href={resolve(item.href as any)} class="font-normal text-base-text-color"
							>{item.label}</a
						>
					{/if}

					{#if index < items.length - 1}
						{#if separator}
							<span class="text-base-text-color">{separator}</span>
						{:else}
							<IconChevronRight class="h-4 w-4" aria-hidden="true" />
						{/if}
					{/if}
				</li>
			{/each}
		</ol>
	</nav></Section.Root
>
