<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		title: string;
		subtitle?: string;
		className?: string;
		fontSize?: 'default' | 'large';
	}
	let { title, subtitle, className, fontSize = 'default' }: Props = $props();
</script>

<div
	class={cn(
		'gap-3.25 tablet:gap-5 tablet:max-w-8/10 mx-auto flex flex-col items-center justify-center',
		fontSize === 'default' && 'mb-6.25 desktop:mb-7.5',
		fontSize === 'large' && 'mb-5.5 tablet:mb-7.5',
		className
	)}
>
	{#if title}
		{@render titleSnip(title)}
	{/if}
	{#if subtitle}
		{@render subtitleSnip(subtitle)}
	{/if}
</div>

{#snippet titleSnip(text: string)}
	<h2
		class={cn(
			'text-center font-medium',
			fontSize === 'default' && 'text-22 tablet:text-23 desktop:text-29',
			fontSize === 'large' && 'tablet:text-28 desktop:text-37 text-xl'
		)}
	>
		{@html text}
	</h2>
{/snippet}

{#snippet subtitleSnip(text: string)}
	<p
		class={cn(
			fontSize === 'default' && 'tablet:text-sm/[140%] text-center text-sm/[135%]',
			fontSize === 'large' && 'tablet:text-base desktop:text-base text-sm'
		)}
	>
		{text}
	</p>
{/snippet}
