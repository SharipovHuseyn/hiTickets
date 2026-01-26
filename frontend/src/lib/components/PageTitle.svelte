<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		title: string;
		subTitle?: string;
		classDiv?: string;
		classTitle?: string;
		classSubTitle?: string;
	}
	let { title, subTitle, classDiv, classTitle, classSubTitle }: Props = $props();
</script>

{#if title && subTitle}
	<div
		class={cn(
			'mx-auto grid grid-cols-1 gap-5 tablet:max-w-8/10 tablet:gap-3.5 desktop:gap-5',
			classDiv
		)}
	>
		{@render titleSnip(title)}
		<p
			class={cn(
				'text-center text-sm/[140%] tablet:text-base/[140%] desktop:text-sm/[140%]',
				classSubTitle
			)}
		>
			{subTitle}
		</p>
	</div>
{:else}
	{@render titleSnip(title)}
{/if}

{#snippet titleSnip(text: string)}
	<h2 class={cn('text-center text-22 font-medium tablet:text-23 desktop:text-29', classTitle)}>
		{text}
	</h2>
{/snippet}

<style>
</style>
