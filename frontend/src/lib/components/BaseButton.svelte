<script lang="ts">
	import type { HTMLButtonAttributes, HTMLAnchorAttributes } from 'svelte/elements';
	import type { Snippet } from 'svelte';

	interface BaseProps {
		type: 'link' | 'button';
		children: Snippet;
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
	{@const { type, children, ...buttonProps } = props as ButtonProps}
	<button
		class="border-accent-blue rounded-default text-accent-blue hover:bg-hover-blue active:bg-active-blue active:border-active-blue flex h-10 items-center justify-center border bg-white px-[18px] text-sm font-normal transition-all hover:text-white active:text-white"
		{...buttonProps}
	>
		{@render children()}
	</button>
{:else}
	{@const { type, children, ...linkProps } = props as LinkProps}
	<a
		{...linkProps}
		class="border-accent-blue rounded-default text-accent-blue hover:bg-hover-blue active:bg-active-blue active:border-active-blue flex h-10 items-center justify-center border bg-white px-[18px] text-sm font-normal transition-all hover:text-white active:text-white"
	>
		{@render children()}
	</a>
{/if}
