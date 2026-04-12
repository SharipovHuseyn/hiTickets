<script lang="ts">
	import IconClose from '$lib/assets/figma/icons/IconClose.svelte';
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		value: string;
		placeholder: string;
		className?: string;
		onOpenCalendar?: () => void;
		name?: string;
		showClose?: boolean;
	}

	let {
		value = $bindable(),
		placeholder,
		name,
		className = '',
		onOpenCalendar,
		showClose = true
	}: Props = $props();

	function clearDate(event: MouseEvent) {
		event.stopPropagation();
		value = '';
	}

	function handleInputClick() {
		onOpenCalendar?.();
	}

	function handleCalendarClick(event: MouseEvent) {
		event.stopPropagation();
		onOpenCalendar?.();
	}
</script>

<div class={cn('relative h-full min-w-0 flex-1 overflow-hidden border-gray-100', className)}>
	<input
		type="text"
		bind:value
		{placeholder}
		readonly
		{name}
		onclick={handleInputClick}
		class="rounded-inherit h-full w-full cursor-pointer border-2 border-transparent bg-transparent px-5 py-[23px] focus:border-accent-blue focus:outline-none"
		class:text-black={value}
		class:text-gray-500={!value}
	/>

	{#if showClose && value}
		<button
			type="button"
			onclick={clearDate}
			class="absolute top-1/2 right-5 flex size-[17px] -translate-y-1/2 items-center justify-center text-gray-500 transition-colors hover:text-black"
			aria-label="Очистить дату"
		>
			<IconClose class="size-full" aria-hidden="true" />
		</button>
	{:else}
		<button
			type="button"
			onclick={handleCalendarClick}
			class="absolute top-1/2 right-5 flex size-[19px] -translate-y-1/2 items-center justify-center text-gray-500 transition-colors hover:text-accent-blue"
			aria-label="Выбрать дату"
		>
			<IconCalendar class="size-full" aria-hidden="true" />
		</button>
	{/if}
</div>
