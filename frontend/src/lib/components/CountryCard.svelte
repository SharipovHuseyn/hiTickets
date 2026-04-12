<script lang="ts">
	import type { Pathname } from '$app/types';
	import { cn } from '$lib/utils';

	interface Props {
		href: Pathname;
		title?: string;
		name: string;
		price: string;
		className?: string;
		imgSrc?: string;
		imgAlt?: string;
	}

	let { href, title, name, className, price, imgSrc, imgAlt }: Props = $props();
</script>

<a
	{href}
	{title}
	aria-label={title ? title : name}
	class={cn(
		'group relative flex h-[150px] w-full flex-col items-start justify-end overflow-hidden rounded-default bg-white bg-cover bg-center px-[14px] py-[10px] text-white desktop:max-w-[288px]',
		className
	)}
>
	<h4 class="z-1 text-left">{name}</h4>
	<p class="p2-semibold z-1">от {price ? price : '0'} ₽</p>
	<img
		src={imgSrc}
		alt={imgAlt}
		class="transition-default absolute inset-0 z-0 h-full w-full object-cover group-hover:scale-110"
	/>
</a>
