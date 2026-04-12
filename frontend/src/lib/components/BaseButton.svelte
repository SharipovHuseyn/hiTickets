<script lang="ts">
	/* eslint-disable svelte/no-unused-props -- type and className are used in {@const} destructuring in the template */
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
	{@const { type: _type, children, className, ...buttonProps } = props as ButtonProps}
	<button
		class={cn(
			'flex h-13 items-center justify-center rounded-default border border-accent-blue px-[18px] text-sm font-normal text-accent-blue transition-all hover:bg-hover-blue hover:text-white active:border-active-blue active:bg-active-blue active:text-white tablet:h-14 desktop:h-10',
			className
		)}
		{...buttonProps}
	>
		{@render children()}
	</button>
{:else}
	{@const { type: _type, children, className, ...linkProps } = props as LinkProps}
	<a
		{...linkProps}
		class={cn(
			'flex h-10 items-center justify-center rounded-default border border-accent-blue px-[18px] text-sm font-normal text-accent-blue transition-all hover:bg-hover-blue hover:text-white active:border-active-blue active:bg-active-blue active:text-white',
			className
		)}
	>
		{@render children()}
	</a>
{/if}
