<script lang="ts">
	import { cn } from '$lib/utils';

	interface SearchInputProps {
		value: string;
		code: string;
		placeholder: string;
		class?: string;
	}

	let {
		value = $bindable(),
		code = $bindable(),
		placeholder,
		class: className = ''
	}: SearchInputProps = $props();
</script>

<div class={cn('relative h-[65px] overflow-hidden rounded-sm bg-white', className)}>
	<input
		type="text"
		bind:value
		{placeholder}
		class="focus:ring-accent-blue rounded-small absolute inset-0 h-full w-full border-0 px-5 py-[21.5px] text-base font-normal text-black placeholder:text-gray-500 focus:outline-none focus:ring-2"
	/>
	{#if code}
		<span
			class="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-[13px] font-semibold leading-none text-gray-500"
		>
			{code}
		</span>
	{/if}
</div>
