<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		name: string;
		href: string;
		imgSrc?: string;
		imgAlt?: string;
		className?: string;
	}

	let { name, href, imgSrc, imgAlt, className = '' }: Props = $props();
</script>

<a
	{href}
	aria-label={`Отели — ${name}`}
	class={cn(
		'group relative flex h-[220px] w-full flex-col items-start justify-end overflow-hidden rounded-default bg-white bg-cover bg-center px-[14px] py-[14px] text-white tablet:h-[260px]',
		className
	)}
>
	<img
		src={imgSrc ?? '/country-placeholder.png'}
		alt={imgAlt ?? name}
		class="transition-default absolute inset-0 z-0 h-full w-full object-cover group-hover:scale-110"
	/>
	<!-- dark overlay -->
	<div class="absolute inset-0 z-1 bg-gradient-to-t from-black/60 to-transparent"></div>

	<div class="z-2 flex w-full flex-col gap-2">
		<h4 class="text-left text-white">{name}</h4>
		<span
			class="transition-default inline-flex w-fit items-center rounded-default border border-white/60 px-3 py-1 text-sm text-white group-hover:bg-white/20"
		>
			Подробнее
		</span>
	</div>
</a>
