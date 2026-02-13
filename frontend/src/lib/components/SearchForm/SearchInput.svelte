<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		value: string;
		iataCode: string;
		placeholder: string;
		className?: string;
		loading?: boolean;
		oninput?: (value: string) => void;
		onkeydown?: (event: KeyboardEvent) => void;
	}

	let {
		value = $bindable(),
		iataCode = $bindable(),
		placeholder,
		className = '',
		loading = false,
		oninput,
		onkeydown
	}: Props = $props();

	function handleInput(event: Event) {
		const target = event.target as HTMLInputElement;
		oninput?.(target.value);
	}

	function handleKeyDown(event: KeyboardEvent) {
		onkeydown?.(event);
	}
</script>

<div class={cn('relative h-[65px] w-full min-w-0 overflow-hidden bg-white', className)}>
	<input
		type="text"
		bind:value
		{placeholder}
		oninput={handleInput}
		onkeydown={handleKeyDown}
		class="h-full w-full rounded-sm border-2 border-transparent bg-white px-5 py-[21.5px] text-black placeholder:text-gray-500 focus:border-accent-blue focus:outline-none"
	/>
	{#if iataCode && !loading}
		<span
			class="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 text-13 leading-none font-semibold text-gray-500"
		>
			{iataCode}
		</span>
	{/if}
	{#if loading}
		<div class="pointer-events-none absolute top-1/2 right-5 flex -translate-y-1/2 items-center">
			<div
				class="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-accent-blue"
			></div>
		</div>
	{/if}
</div>
