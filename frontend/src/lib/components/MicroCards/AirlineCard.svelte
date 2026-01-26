<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';
	import { getAirlineLogoUrl } from '$lib/utils/airline-logo';
	interface Props {
		name: string;
		code: string;
		href: string;
		logo?: string;
		showArrow?: boolean;
		className?: string;
	}
	let { href, name, code, logo }: Props = $props();
	let showFallback = $state(false);
	const imgUrl = logo ? logo : getAirlineLogoUrl(code);
</script>

<MicroCardRoot {href} className="flex flex-row gap-3 px-6.25 py-5 desktop:px-5.25 desktop:py-4.25">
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
	<div class="relative flex min-h-px min-w-px flex-1 flex-col items-start">
		<p
			class="p4 text-base-text overflow-hidden text-left text-sm leading-[22px] font-medium overflow-ellipsis group-hover:text-hover-blue group-active:text-active-blue"
		>
			{name}
		</p>
		<span
			class="overflow-hidden text-left text-sm leading-[22px] font-normal overflow-ellipsis text-gray-500"
		>
			{code}
		</span>
	</div>
</MicroCardRoot>

<style>
</style>
