<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	interface Props {
		children?: Snippet;
		className?: string;
	}

	let { children, className }: Props = $props();
</script>

<section class={cn('desktop:max-w-[1200px] mx-auto w-full', className)}>
	{@render children?.()}
</section>
