<script lang="ts">
	import IconClose from '$lib/assets/figma/icons/IconClose.svelte';
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';
	import { cn } from '$lib/utils';

	interface Props {
		value: string;
		placeholder: string;
		showClose?: boolean;
		className?: string;
		onOpenCalendar?: () => void;
		name?: string;
	}

	let {
		value = $bindable(),
		placeholder,
		showClose = false,
		name,
		className = '',
		onOpenCalendar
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
		class="focus:border-accent-blue rounded-inherit h-full w-full cursor-pointer border-2 border-transparent bg-transparent px-5 py-[23px] focus:outline-none"
		class:text-black={value}
		class:text-gray-500={!value}
	/>

	{#if value}
		<button
			type="button"
			onclick={clearDate}
			class="absolute right-5 top-1/2 flex size-[17px] -translate-y-1/2 items-center justify-center text-gray-500 transition-colors hover:text-black"
			aria-label="Очистить дату"
		>
			<IconClose class="size-full" aria-hidden="true" />
		</button>
	{:else}
		<button
			type="button"
			onclick={handleCalendarClick}
			class="hover:text-accent-blue absolute right-5 top-1/2 flex size-[19px] -translate-y-1/2 items-center justify-center text-gray-500 transition-colors"
			aria-label="Выбрать дату"
		>
			<IconCalendar class="size-full" aria-hidden="true" />
		</button>
	{/if}
</div>
