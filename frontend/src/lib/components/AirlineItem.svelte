<script lang="ts">
	import ArrowForwardIos from '$lib/assets/figma/icons/ArrowForwardIos.svelte';
	import { cn } from '$lib/utils';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';

	interface Props {
		name: string;
		code: string;
		href: string;
		logo?: string;
		showArrow?: boolean;
		className?: string;
	}

	let { href, name, code, logo, showArrow = false, className }: Props = $props();
	let showFallback = $state(false);
	const imgUrl = logo ? logo : getAirlineLogoUrl(code);
</script>

<a
	{href}
	class={cn(
		'group flex cursor-pointer items-center gap-2.5 rounded-default border-b border-b-gray-bg px-[21px] py-[17px] text-start tablet:border-none',
		className
	)}
>
	<div class="relative flex size-10 shrink-0 items-center justify-center">
		<div class="relative size-10 shrink-0">
			{#if imgUrl}
				<img
					src={imgUrl}
					alt={name}
					class="absolute inset-0 h-full w-full rounded-full object-cover"
					onerror={() => (showFallback = true)}
				/>
			{/if}
			{#if showFallback || !imgUrl}
				<div
					class="absolute inset-0 flex h-full w-full items-center justify-center rounded-full bg-active-blue object-cover font-normal text-white"
				>
					{code}
				</div>
			{/if}
		</div>
	</div>
	<div class="relative flex min-h-px min-w-px flex-1 flex-col">
		<p
			class="p4 overflow-hidden text-sm leading-[22px] font-medium overflow-ellipsis text-(--base-text-color) group-hover:text-hover-blue group-active:text-active-blue"
		>
			{name}
		</p>
		<p class="overflow-hidden text-sm leading-[22px] font-normal overflow-ellipsis text-gray-500">
			{code}
		</p>
	</div>
	<ArrowForwardIos class="size-[18.92px] shrink-0 text-gray-400 tablet:hidden" />
</a>
