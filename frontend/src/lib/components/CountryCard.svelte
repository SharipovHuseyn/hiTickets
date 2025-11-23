<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		href: string;
		title?: string;
		country: string;
		name: string;
		price: string;
		className?: string;
		imgSrc?: string;
		imgAlt?: string;
	}

	let { href, title, country, className, price, imgSrc, imgAlt }: Props = $props();
</script>

<a
	{href}
	{title}
	aria-label={title ? title : country}
	class={cn(
		'desktop:max-w-[288px] rounded-default group relative flex h-[150px] w-full flex-col items-start justify-end overflow-hidden bg-white bg-cover bg-center px-[14px] py-[10px] text-white',
		className
	)}
>
	<h4 class="z-1">{country}</h4>
	<p class="z-1 p2-semibold">от {price ? price : '0'} ₽</p>
	<img
		src={imgSrc}
		alt={imgAlt}
		class="transition-default absolute inset-0 z-0 h-full w-full object-cover group-hover:scale-110"
	/>
</a>
