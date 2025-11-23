<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		title: string;
		subTitle?: string;
		classTitle?: string;
		classSubTitle?: string;
		classContainer?: string;
	}
	let { title, subTitle, classTitle, classSubTitle, classContainer }: Props = $props();
</script>

{#if title && subTitle}
	<div class={cn("gap-3.25 tablet:gap-5 tablet:max-w-8/10 flex flex-col items-center justify-center", classContainer)}>
		{@render titleSnip(title)}
		<p class={cn('tablet:text-sm/[140%] text-center text-sm/[135%]', classSubTitle)}>
			{subTitle}
		</p>
	</div>
{:else}
	{@render titleSnip(title)}
{/if}

{#snippet titleSnip(text: string)}
	<h3 class={cn('text-22 tablet:text-23 desktop:text-29 text-center font-medium', classTitle)}>
		{text}
	</h3>
{/snippet}

<style>
</style>
