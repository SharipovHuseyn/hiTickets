<script lang="ts">
	import { cn } from '$lib/utils';

	let { name, selectedName, onClick }: { onClick: () => void; selectedName?: string; name: string } =
		$props();
</script>

<button
	onclick={onClick}
	class={cn(
		'cursor-pointer hover:bg-accent-blue desktop:h-7.5 desktop:w-7.5 flex h-10 w-10 aspect-square items-center justify-center rounded-full text-xs transition-all hover:text-white',
		selectedName === name ? 'bg-accent-blue text-white' : ''
	)}
>
	{name}
</button>

<style>
</style>
