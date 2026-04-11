<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	interface Props {
		children: Snippet;
		class?: string;
	}

	let { children, class: className }: Props = $props();
</script>

<!--
	На мобильных — горизонтальный скролл без переноса.
	На планшете и выше — перенос строк (flex-wrap).
	Центрирование добавляется через class="tablet:justify-center".
-->
<div
	class={cn('flex w-full min-w-0 gap-2 overflow-x-auto tablet:flex-wrap', className)}
	style="scrollbar-width: none"
>
	{@render children()}
</div>
