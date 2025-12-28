<script lang="ts">
	import MicroCardRoot from './MicroCardRoot.svelte';
	interface Props {
		name: string;
		code: string;
		href: string;
		logo?: string;
		showArrow?: boolean;
		className?: string;
	}
	let { href, name, code, logo }: Props = $props();
</script>

<MicroCardRoot {href} className="flex flex-row gap-3 px-6.25 py-5 desktop:px-5.25 desktop:py-4.25">
	<div class="relative size-10 shrink-0">
		{#if logo}
			<img src={logo} alt={name} class="absolute inset-0 h-full w-full rounded-full object-cover" />
		{:else}
			<div
				class="bg-active-blue absolute inset-0 flex h-full w-full items-center justify-center rounded-full object-cover font-normal text-white"
			>
				{code}
			</div>
		{/if}
	</div>
	<div class="relative flex min-h-px min-w-px flex-1 flex-col items-start">
		<p
			class="p4 text-left text-base-text group-hover:text-hover-blue group-active:text-active-blue overflow-hidden overflow-ellipsis text-sm font-medium leading-[22px]"
		>
			{name}
		</p>
		<span
			class="overflow-hidden overflow-ellipsis text-sm font-normal leading-[22px] text-gray-500 text-left"
		>
			{code}
		</span>
	</div>
</MicroCardRoot>

<style>
</style>
