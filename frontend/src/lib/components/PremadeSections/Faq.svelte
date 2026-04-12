<script lang="ts">
	import IconBigSuitesDesktop from '$lib/components/icons/BigSuites/desktop.svelte';
	import IconBigSuitesMobile from '$lib/components/icons/BigSuites/mobile.svelte';
	import IconBigSuitesTablet from '$lib/components/icons/BigSuites/tablet.svelte';
	import IconTelegram from '$lib/components/icons/IconTelegram.svelte';
	import type { Snippet } from 'svelte';
	import * as Section from '$lib/components/Section';
	import { IconArrowBottom } from '../icons';
	import { slide } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import { resolve } from '$app/paths';

	let {
		qa,
		sectionId = 'faq'
	}: { qa: { id: string | number; title: string; content: string }[]; sectionId?: string } =
		$props();

	let visibleQuestion = $state<string | number | null>(null);
</script>

<Section.Root
	className="bg-accent-blue rounded-default overflow-hidden"
	id={sectionId}
	aria-labelledby="title-faq"
>
	<div
		class=" transition-default rounded-b-default bg-section-bg px-5 pt-5 tablet:px-7.5 tablet:pt-7.5 desktop:px-8.75 desktop:pt-8.75"
	>
		<h2 class="mb-[13px]" id="title-faq">Часто задаваемые вопросы</h2>
		<ul class="[&_li]:not-last:border-b [&_li]:not-last:border-b-gray-bg">
			{#each qa as item}
				<li>
					{@render qaItem(item.id, item.title, item.content)}
				</li>
			{/each}
		</ul>
	</div>
	<div
		class="relative flex flex-col rounded-b-default bg-accent-blue p-5 pb-6 text-white tablet:pb-7.5 desktop:justify-between desktop:px-11.25 desktop:py-10.5 desktop:pb-10.5"
	>
		<div class="w-full tablet:w-1/2 desktop:w-1/3">
			<h2 class="mb-[7px] tablet:mb-4 tablet:text-28 desktop:text-37">Остались вопросы?</h2>
			<p class="mb-5 tablet:mb-6.25">
				Просто напишите нам в Telegram-чате. Постараемся помочь как можно быстрее!
			</p>
		</div>
		<a
			href={resolve('/')}
			class="flex h-11.25 w-full items-center justify-center gap-3 self-end rounded-lg bg-white px-8 py-2.5 text-black tablet:h-12.5 tablet:w-fit"
			><IconTelegram /> Перейти в Телеграм</a
		>
		<!-- background image -->
		<span class="absolute right-0 bottom-0 z-0 tablet:hidden desktop:right-1/2">
			<IconBigSuitesMobile />
		</span>
		<span
			class="absolute right-0 bottom-0 z-0 hidden tablet:block desktop:right-1/2 desktop:hidden"
		>
			<IconBigSuitesTablet />
		</span>
		<span
			class="absolute inset-0 top-1/4 bottom-0 left-1/2 z-0 hidden -translate-x-1/2 -translate-y-1/2 tablet:hidden desktop:block"
		>
			<IconBigSuitesDesktop />
		</span>
	</div>
</Section.Root>

{#snippet qaItem(id: string | number, title: string, content: string)}
	<div class="flex flex-col gap-2.5 py-5">
		<button
			type="button"
			class={`${visibleQuestion === id ? 'text-accent-blue' : ''} flex items-center justify-between text-start text-base font-semibold transition-colors desktop:text-lg`}
			onclick={() => {
				if (visibleQuestion === id) {
					visibleQuestion = null;
				} else {
					visibleQuestion = id;
				}
			}}
			><span class="w-4/5">{title}</span>
			<span class="flex h-10 w-10 items-center justify-center"
				><IconArrowBottom
					class={`${visibleQuestion === id ? 'rotate-180' : ''} transition-all`}
				/></span
			>
		</button>
		{#if visibleQuestion === id}
			<p transition:slide={{ delay: 0, axis: 'y', duration: 300, easing: quintOut }}>
				{content}
			</p>
		{/if}
	</div>
{/snippet}
