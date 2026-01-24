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
		layout?: 'image-left' | 'image-top';
	}

	let {
		className,
		title,
		content,
		imgAlt,
		imgUrl = 'seo-placeholder.png',
		layout = 'image-left'
	}: Props = $props();
	let isTextExpanded = $state<boolean>(false);
</script>

<div class={cn(layout === 'image-top' && 'flex flex-col gap-2.5')}>
	<div
		class={cn(
			'transition-default rounded-default bg-section-bg grid overflow-hidden',
			layout === 'image-left' && 'desktop:grid-cols-[1fr_2fr] desktop:gap-7 row-auto grid-cols-1',
			layout === 'image-top' && 'grid-cols-1',
			className
		)}
	>
		<div
			class={cn(
				'rounded-default desktop:max-h-fit relative max-h-[185px] overflow-hidden',
				layout === 'image-top' && 'desktop:h-[300px] h-[185px]'
			)}
		>
			<img src={imgUrl} alt={imgAlt} class="h-full w-full object-cover" />
			{#if layout === 'image-top'}
				<h3
					class="desktop:bottom-12.5 desktop:left-12 bottom-5.5 left-4.5 tablet:left-10.5 tablet:bottom-9.5 desktop:text-[38px] tablet:text-[36px] text-22 absolute text-white"
					id="title-block-seo"
				>
					{title}
				</h3>
			{/if}
		</div>
		<div
			class={cn(
				layout === 'image-left' && 'desktop:py-9 desktop:pe-9 desktop:ps-0 p-5',
				layout === 'image-top' &&
					'tablet:py-7.5 tablet:px-9.5 desktop:py-10.5 desktop:px-11.5 px-3.5 py-5'
			)}
		>
			{#if layout === 'image-left'}
				<h3 class="tablet:text-22 mb-5" id="title-block-seo">{title}</h3>
			{/if}
			<p
				class={cn(
					'transition-default text-shuttle-gray ',
					!isTextExpanded && 'line-clamp-3'
				)}
			>
				{content}
			</p>
			{#if layout === 'image-left'}
				<button
					type="button"
					onclick={() => (isTextExpanded = !isTextExpanded)}
					class="text-accent-blue items-center-safe gap-1.25 flex text-sm"
					><span>Развернуть</span><span
						class={cn('transition-default', isTextExpanded && 'rotate-180')}
					>
						<IconArrowBottom />
					</span></button
				>
			{/if}
		</div>
	</div>
	{#if layout === 'image-top'}
		<button
			type="button"
			onclick={() => (isTextExpanded = !isTextExpanded)}
			class="items-center-safe rounded-default flex w-full justify-center gap-2 bg-white py-3.5 text-sm"
			><span>Показать ещё</span><span
				class={cn('text-accent-blue transition-default', isTextExpanded && 'rotate-180')}
			>
				<IconArrowBottom />
			</span></button
		>
	{/if}
</div>
