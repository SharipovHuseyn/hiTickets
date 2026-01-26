<script lang="ts">
	import { cn } from '$lib/utils';
	import BaseButton from './BaseButton.svelte';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';

	interface Props {
		value: string;
		placeholder?: string;
		class?: string;
	}

	let {
		value = $bindable(),
		placeholder = 'Введите ваш email',
		class: className = ''
	}: Props = $props();
</script>

<div class={cn('relative h-[60px] overflow-hidden rounded-sm bg-white', className)}>
	<input
		type="email"
		bind:value
		{placeholder}
		class="rounded-small absolute inset-0 h-full w-full border-0 px-5 py-[21.5px] text-base font-normal text-black placeholder:text-gray-500 focus:ring-2 focus:ring-accent-blue focus:outline-none"
	/>
	<BaseButton
		type="button"
		className={cn(
			'absolute top-1/2 right-2 -translate-y-1/2 bg-accent-blue dark:bg-accent-blue text-white hover:bg-hover-strong-blue active:bg-active-blue h-[45px] desktop:h-[45px] tablet:h-[45px] w-[47px]',
			className
		)}
	>
		<span class="h-4.5 w-4.5">
			<IconArrowTopRight color="white" />
		</span>
	</BaseButton>
</div>
