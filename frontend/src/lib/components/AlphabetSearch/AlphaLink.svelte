<script lang="ts">
	import { cn } from '$lib/utils';

	let {
		name,
		selectedName,
		onClick,
		disabled
	}: { onClick: () => void; selectedName?: string; name: string; disabled?: boolean } = $props();
</script>

<button
	onclick={onClick}
	class={cn(
		'hover:bg-accent-blue desktop:h-7.5 desktop:w-7.5 flex aspect-square h-10 w-10 cursor-pointer items-center justify-center rounded-full text-xs transition-all hover:text-white disabled:cursor-not-allowed disabled:opacity-50',
		selectedName === name ? 'bg-accent-blue text-white' : ''
	)}
	{disabled}
>
	{name}
</button>

<style>
</style>
