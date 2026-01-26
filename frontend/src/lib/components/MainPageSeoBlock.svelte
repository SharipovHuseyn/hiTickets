<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import IconRocketUp from '$lib/components/icons/IconRocketUp.svelte';
	import IconArrowBottom from './icons/IconArrowBottom.svelte';

	interface Props {
		children?: Snippet;
		className?: string;
		title: string;
		subTitle: string;
		content: string;
	}

	let { children, className, title, subTitle, content }: Props = $props();
	let isTextExpanded = $state<boolean>(false);
</script>

<div
	class={cn(
		'transition-default rounded-default bg-section-bg p-3.75 tablet:p-7.5 desktop:flex desktop:items-start desktop:justify-between desktop:gap-17 desktop:px-10 desktop:py-8.75',
		className
	)}
>
	{@render children?.()}
	<div class="basis-2/5">
		<h3 class="mb-5" id="title-block-seo">
			{title}
		</h3>
		<div class="mb-[30px] flex items-center justify-start gap-[19px]">
			<div
				class="flex h-11 w-[47px] items-center justify-center rounded-default bg-white shadow-xl"
			>
				<IconRocketUp />
			</div>
			<p>{subTitle}</p>
		</div>
	</div>
	<div class="basis-3/5">
		<p class={cn('transition-default mb-[15px]', !isTextExpanded && 'line-clamp-3')}>
			{content}
		</p>
		<button
			type="button"
			onclick={() => (isTextExpanded = !isTextExpanded)}
			class="flex items-center-safe gap-1.25 text-sm text-accent-blue"
			><span>Развернуть</span><span class="transition-default {isTextExpanded ? 'rotate-180' : ''}">
				<IconArrowBottom />
			</span></button
		>
	</div>
</div>
