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
			'desktop:gap-5 tablet:gap-3.5 tablet:max-w-8/10 mx-auto grid grid-cols-1 gap-5',
			classDiv
		)}
	>
		{@render titleSnip(title)}
		<p
			class={cn(
				'tablet:text-base/[140%] desktop:text-sm/[140%] text-center text-sm/[140%]',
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
	<h2 class={cn('desktop:text-29 tablet:text-23 text-22 text-center font-medium', classTitle)}>
		{text}
	</h2>
{/snippet}

<style>
</style>
