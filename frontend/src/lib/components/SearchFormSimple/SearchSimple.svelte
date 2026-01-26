<script lang="ts">
	import { cn } from '$lib/utils';
	import SearchTicketsButton from '../SearchTicketsButton.svelte';

	let {
		className,
		placeholder,
		value = $bindable(),
		onChange,
		onKeyDown
	}: {
		className?: string;
		placeholder: string;
		value: string;
		onChange?: () => void;
		onKeyDown?: () => void;
	} = $props();
</script>

<div class={cn('flex h-[66px] w-full rounded-default bg-input-bg', className)}>
	<div class={cn('relative h-full w-full overflow-hidden rounded-l-default', className)}>
		<input
			type="text"
			bind:value
			{placeholder}
			onchange={onChange}
			onkeydown={onKeyDown}
			class="rounded-small absolute inset-0 h-full w-full border-0 bg-input-bg px-5 py-[21.5px] text-input-text placeholder:text-input-placeholder focus:ring-accent-blue focus:outline-none"
		/>
	</div>
	<SearchTicketsButton>Искать</SearchTicketsButton>
</div>

<style>
</style>
