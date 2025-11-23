<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Snippet } from 'svelte';
	import IconArrowBottom from './icons/IconArrowBottom.svelte';

	interface Props {
		className?: string;
		title: string;
		content: string;
		imgUrl: string;
		imgAlt: string;
	}

	let { className, title, content, imgAlt, imgUrl = 'seo-placeholder.png' }: Props = $props();
	let isTextExpanded = $state<boolean>(false);
</script>

<div
	class={cn(
		'transition-default dark:bg-section-bg rounded-default desktop:gap-7 grid grid-cols-1 row-auto desktop:grid-cols-[1fr_2fr] bg-white overflow-hidden',
		className
	)}
>
	<div class="overflow-hidden rounded-default max-h-[185px] desktop:max-h-fit">
		<img src={imgUrl} alt={imgAlt} class="h-full w-full object-cover" />
	</div>
	<div class="desktop:py-9 desktop:pe-9 desktop:ps-0 p-5">
		<h3 class="mb-5 tablet:text-[22px]" id="title-block-seo">{title}</h3>
		<p class={cn('transition-default mb-[15px] text-shuttle-gray', !isTextExpanded && 'line-clamp-3')}>{content}</p>
		<button
			type="button"
			onclick={() => (isTextExpanded = !isTextExpanded)}
			class="text-accent-blue items-center-safe gap-1.25 flex text-sm"
			><span>Развернуть</span><span class="transition-default {isTextExpanded ? 'rotate-180' : ''}">
				<IconArrowBottom />
			</span></button
		>
	</div>
</div>
