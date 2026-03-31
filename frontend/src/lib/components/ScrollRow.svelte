<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		scrollBy?: number;
		showProgress?: boolean;
		children: Snippet;
	}

	let { scrollBy = 304, showProgress = false, children }: Props = $props();

	let scrollEl = $state<HTMLElement | null>(null);
	let canScrollLeft = $state(false);
	let canScrollRight = $state(false);
	let scrollProgress = $state(0);

	function updateBtns() {
		const el = scrollEl;
		if (!el) return;
		canScrollLeft = el.scrollLeft > 0;
		canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
		const max = el.scrollWidth - el.clientWidth;
		scrollProgress = max > 0 ? el.scrollLeft / max : 0;
	}

	function scroll(dir: 1 | -1) {
		scrollEl?.scrollBy({ left: dir * scrollBy, behavior: 'smooth' });
	}

	$effect(() => {
		const el = scrollEl;
		if (!el) return;
		updateBtns();
		el.addEventListener('scroll', updateBtns);
		return () => el.removeEventListener('scroll', updateBtns);
	});
</script>

<div class="relative">
	<div
		bind:this={scrollEl}
		class="flex flex-row gap-4 overflow-x-auto"
		style="scrollbar-width: none"
	>
		{@render children()}
	</div>

	{#if canScrollLeft}
		<button
			onclick={() => scroll(-1)}
			class="absolute top-1/2 -left-5 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-section-bg p-3 shadow-md transition hover:bg-gray-100 tablet:flex dark:hover:bg-accordion-bg"
			aria-label="Назад"
		>
			<svg width="20" height="20" viewBox="0 0 20 20" fill="none" class="text-accent-blue">
				<path
					d="M12.5 15L7.5 10L12.5 5"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
		</button>
	{/if}

	{#if canScrollRight}
		<button
			onclick={() => scroll(1)}
			class="absolute top-1/2 -right-5 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-section-bg p-3 shadow-md transition hover:bg-gray-100 tablet:flex dark:hover:bg-accordion-bg"
			aria-label="Вперёд"
		>
			<svg width="20" height="20" viewBox="0 0 20 20" fill="none" class="text-accent-blue">
				<path
					d="M7.5 5L12.5 10L7.5 15"
					stroke="currentColor"
					stroke-width="1.5"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
		</button>
	{/if}
</div>

{#if showProgress}
	<div class="mt-[15px] h-1 w-full rounded-full bg-selected-blue">
		<div
			class="h-full rounded-full bg-accent-blue transition-all duration-150"
			style="width: {Math.round(scrollProgress * 100)}%"
		></div>
	</div>
{/if}
