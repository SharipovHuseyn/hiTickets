<script lang="ts">
	import type { ComponentProps, Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import type { HTMLAttributes } from 'svelte/elements';

	interface Props extends HTMLAttributes<HTMLElement> {
		children?: Snippet;
		className?: string;
	}

	let { children, className, ...restProps }: Props = $props();
</script>

<section class={cn('mx-auto w-full desktop:max-w-[1200px]', className)} {...restProps}>
	{@render children?.()}
</section>
