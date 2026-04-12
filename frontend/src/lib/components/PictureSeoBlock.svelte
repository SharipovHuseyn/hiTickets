<script lang="ts">
	/* eslint-disable svelte/no-at-html-tags -- content is from trusted CMS source */
	import { cn } from '$lib/utils';
	import IconArrowBottom from './icons/IconArrowBottom.svelte';

	interface Props {
		className?: string;
		title: string;
		content: string; // HTML string
		imgUrl: string;
		imgAlt?: string | undefined;
		layout?: 'image-left' | 'image-top';
	}

	let { className, title, content, imgAlt, imgUrl, layout = 'image-left' }: Props = $props();
	let isTextExpanded = $state<boolean>(false);
</script>

<div class={cn(layout === 'image-top' && 'flex flex-col gap-2.5')}>
	<div
		class={cn(
			'transition-default grid overflow-hidden rounded-default bg-section-bg',
			layout === 'image-left' && 'row-auto grid-cols-1 desktop:grid-cols-[1fr_2fr] desktop:gap-7',
			layout === 'image-top' && 'grid-cols-1',
			className
		)}
	>
		<div
			class={cn(
				'relative max-h-[185px] overflow-hidden rounded-default desktop:max-h-fit',
				layout === 'image-top' && 'h-[185px] desktop:h-[300px]'
			)}
		>
			<img src={imgUrl} alt={imgAlt} class="h-full w-full object-cover" />
			{#if layout === 'image-top'}
				<h3
					class="absolute bottom-5.5 left-4.5 text-22 text-white tablet:bottom-9.5 tablet:left-10.5 tablet:text-[36px] desktop:bottom-12.5 desktop:left-12 desktop:text-[38px]"
					id="title-block-seo"
				>
					{title}
				</h3>
			{/if}
		</div>
		<div
			class={cn(
				layout === 'image-left' && 'p-5 desktop:py-9 desktop:ps-0 desktop:pe-9',
				layout === 'image-top' &&
					'px-3.5 py-5 tablet:px-9.5 tablet:py-7.5 desktop:px-11.5 desktop:py-10.5'
			)}
		>
			{#if layout === 'image-left'}
				<h3 class="mb-5 tablet:text-22" id="title-block-seo">{title}</h3>
			{/if}
			<div class={cn('transition-default text-shuttle-gray ', !isTextExpanded && 'line-clamp-3')}>
				{@html content}
			</div>
			{#if layout === 'image-left'}
				<button
					type="button"
					onclick={() => (isTextExpanded = !isTextExpanded)}
					class="flex items-center-safe gap-1.25 text-sm text-accent-blue"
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
			class="flex w-full items-center-safe justify-center gap-2 rounded-default bg-white py-3.5 text-sm"
			><span>Показать ещё</span><span
				class={cn('transition-default text-accent-blue', isTextExpanded && 'rotate-180')}
			>
				<IconArrowBottom />
			</span></button
		>
	{/if}
</div>
