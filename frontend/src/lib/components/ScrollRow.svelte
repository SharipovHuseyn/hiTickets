<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		scrollBy?: number;
		children: Snippet;
	}

	let { scrollBy = 304, children }: Props = $props();

	let scrollEl = $state<HTMLElement | null>(null);
	let canScrollLeft = $state(false);
	let canScrollRight = $state(false);

	function updateBtns() {
		const el = scrollEl;
		if (!el) return;
		canScrollLeft = el.scrollLeft > 0;
		canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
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
			class="absolute top-1/2 -left-5 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white p-3 shadow-md transition hover:bg-gray-50 tablet:flex"
			aria-label="Назад"
		>
			<svg width="20" height="20" viewBox="0 0 20 20" fill="none">
				<path d="M12.5 15L7.5 10L12.5 5" stroke="#1A63FF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
			</svg>
		</button>
	{/if}

	{#if canScrollRight}
		<button
			onclick={() => scroll(1)}
			class="absolute top-1/2 -right-5 z-10 hidden -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white p-3 shadow-md transition hover:bg-gray-50 tablet:flex"
			aria-label="Вперёд"
		>
			<svg width="20" height="20" viewBox="0 0 20 20" fill="none">
				<path d="M7.5 5L12.5 10L7.5 15" stroke="#1A63FF" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
			</svg>
		</button>
	{/if}
</div>
