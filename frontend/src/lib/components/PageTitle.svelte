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
	<div class={cn("gap-4 tablet:gap-5 tablet:max-w-8/10 grid grid-cols-1 mx-auto", classDiv)}>
		{@render titleSnip(title)}
		<p class={cn('tablet:text-sm/[140%] text-center text-sm/[135%]', classSubTitle)}>
			{subTitle}
		</p>
	</div>
{:else}
	{@render titleSnip(title)}
{/if}

{#snippet titleSnip(text: string)}
	<h2 class={cn('text-37 text-center font-medium', classTitle)}>
		{text}
	</h2>
{/snippet}

<style>
</style>
