<script lang="ts">
	import type { HTMLButtonAttributes, HTMLAnchorAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	interface BaseProps {
		type: 'link' | 'button';
		children: Snippet;
		className?: string;
	}

	type LinkProps = BaseProps & {
		type: 'link';
	} & Omit<HTMLAnchorAttributes, 'type'>;

	type ButtonProps = BaseProps & {
		type: 'button';
	} & Omit<HTMLButtonAttributes, 'type'>;

	type Props = LinkProps | ButtonProps;

	let props: Props = $props();
</script>

{#if props.type === 'button'}
	{@const { type, children, className, ...buttonProps } = props as ButtonProps}
	<button
		class={cn(
			'dark:bg-section-bg border-accent-blue rounded-default text-accent-blue hover:bg-hover-blue active:bg-active-blue active:border-active-blue h-13 tablet:h-14 desktop:h-10 flex items-center justify-center border bg-white px-[18px] text-sm font-normal transition-all hover:text-white active:text-white',
			className
		)}
		{...buttonProps}
	>
		{@render children()}
	</button>
{:else}
	{@const { type, children, className, ...linkProps } = props as LinkProps}
	<a
		{...linkProps}
		class={cn(
			'dark:bg-section-bg border-accent-blue rounded-default text-accent-blue hover:bg-hover-blue active:bg-active-blue active:border-active-blue flex h-10 items-center justify-center border bg-white px-[18px] text-sm font-normal transition-all hover:text-white active:text-white',
			className
		)}
	>
		{@render children()}
	</a>
{/if}
