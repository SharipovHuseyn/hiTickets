<script lang="ts">
	import type { Pathname } from '$app/types';
	import { cn } from '$lib/utils';

	interface Props {
		name: string;
		href: Pathname;
		imgSrc?: string;
		imgAlt?: string;
		className?: string;
	}

	let { name, href, imgSrc, imgAlt, className = '' }: Props = $props();
</script>

<div
	class={cn(
		'group relative flex h-[220px] w-full flex-col items-start justify-end overflow-hidden rounded-default bg-section-bg bg-cover bg-center px-3.5 py-3.5 text-white tablet:h-[260px]',
		className
	)}
>
	<img
		src={imgSrc ?? '/country-placeholder.png'}
		alt={imgAlt ?? name}
		class="transition-default absolute inset-0 z-0 h-full w-full object-cover group-hover:scale-110"
	/>
	<!-- dark overlay -->
	<div class="absolute inset-0 z-1 bg-linear-to-t from-black/60 to-transparent"></div>

	<div class="z-2 flex w-full flex-col items-center gap-3">
		<h4 class="w-full text-left text-white">{name}</h4>
		<a
			{href}
			class="transition-default p3 flex h-[43px] w-[256px] items-center justify-center rounded-[9px] bg-white/40 px-7 text-white hover:bg-white/50"
		>
			Подробнее
		</a>
	</div>
</div>
