<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		value: string;
		code: string;
		placeholder: string;
		className?: string;
		loading?: boolean;
		oninput?: (value: string) => void;
		onkeydown?: (event: KeyboardEvent) => void;
	}

	let {
		value = $bindable(),
		code = $bindable(),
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
		class="focus:border-accent-blue h-full w-full rounded-sm border-2 border-transparent bg-white px-5 py-[21.5px] text-black placeholder:text-gray-500 focus:outline-none"
	/>
	{#if code && !loading}
		<span
			class="text-13 pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 font-semibold leading-none text-gray-500"
		>
			{code}
		</span>
	{/if}
	{#if loading}
		<div class="pointer-events-none absolute right-5 top-1/2 flex -translate-y-1/2 items-center">
			<div
				class="border-t-accent-blue h-4 w-4 animate-spin rounded-full border-2 border-gray-300"
			></div>
		</div>
	{/if}
</div>
