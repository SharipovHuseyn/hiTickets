<script lang="ts">
	import { cn } from '$lib/utils';
	import type { Snippet } from 'svelte';
	import SearchTicketsButton from '../SearchTicketsButton.svelte';

	let {
		className,
		placeholder,
		value = $bindable(),
		onChange,
		onKeyDown
	}: { className?: string; placeholder: string; value: string; onChange?: () => void, onKeyDown?: () => void } = $props();
</script>

<div class={cn('rounded-default flex h-[66px] w-full bg-white', className)}>
	<div class={cn('rounded-default relative h-full w-full overflow-hidden', className)}>
		<input
			type="text"
			bind:value
			{placeholder}
			onchange={onChange}
			onkeydown={onKeyDown}
			class="focus:ring-accent-blue rounded-small absolute inset-0 h-full w-full border-0 px-5 py-[21.5px] text-base font-normal text-black placeholder:text-gray-500 focus:outline-none focus:ring-2"
		/>
	</div>
	<SearchTicketsButton>Искать</SearchTicketsButton>
</div>

<style>
</style>
