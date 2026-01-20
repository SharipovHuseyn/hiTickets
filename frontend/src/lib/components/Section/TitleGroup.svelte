<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		title: string;
		subtitle?: string;
		classTitle?: string;
		classSubTitle?: string;
		classContainer?: string;
		fontSize?: 'default' | 'large';
	}
	let {
		title,
		subtitle,
		classTitle,
		classSubTitle,
		classContainer,
		fontSize = 'default'
	}: Props = $props();
</script>

{#if title && subtitle}
	<div
		class={cn(
			'gap-3.25 tablet:gap-5 tablet:max-w-8/10 mx-auto flex flex-col items-center justify-center',
			classContainer
		)}
	>
		{@render titleSnip(title)}
		<p
			class={cn(
				fontSize === 'default' && 'tablet:text-sm/[140%] text-center text-sm/[135%]',
				fontSize === 'large' && 'tablet:text-base desktop:text-base text-sm',
				classSubTitle
			)}
		>
			{subtitle}
		</p>
	</div>
{:else}
	{@render titleSnip(title)}
{/if}

{#snippet titleSnip(text: string)}
	<h2
		class={cn(
			'text-center font-medium',
			fontSize === 'default' && 'text-22 tablet:text-23 desktop:text-29',
			fontSize === 'large' && 'tablet:text-28 desktop:text-37 text-xl',
			classTitle
		)}
	>
		{text}
	</h2>
{/snippet}

<style>
</style>
