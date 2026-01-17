<script lang="ts">
	import IconClose from '$lib/assets/figma/icons/IconClose.svelte';
	import IconCalendar from '$lib/assets/figma/icons/IconCalendar.svelte';

	interface DateInputProps {
		value: string;
		placeholder: string;
		showClose?: boolean;
		class?: string;
	}

	let { value = $bindable(), placeholder, showClose = false, class: className = '' }: DateInputProps = $props();

	function clearDate() {
		value = '';
	}
</script>

<div class="relative h-full overflow-hidden {className}">
	<input
		type="text"
		bind:value
		{placeholder}
		class="w-full h-full px-5 py-[23px] text-base font-normal border-2 border-transparent bg-transparent focus:outline-none focus:border-accent-blue rounded-inherit"
		class:text-black={value}
		class:text-gray-500={!value}
	/>
	
	{#if showClose && value}
		<button
			type="button"
			onclick={clearDate}
			class="absolute left-[151px] top-1/2 -translate-y-1/2 size-[17px] flex items-center justify-center text-gray-500 hover:text-black transition-colors"
			aria-label="Очистить дату"
		>
			<IconClose class="size-full" aria-hidden="true" />
		</button>
	{/if}
	
	<button
		type="button"
		class="absolute right-5 top-[23px] size-[19px] flex items-center justify-center text-gray-500 hover:text-accent-blue transition-colors"
		aria-label="Выбрать дату"
	>
		<IconCalendar class="size-full" aria-hidden="true" />
	</button>
</div>
