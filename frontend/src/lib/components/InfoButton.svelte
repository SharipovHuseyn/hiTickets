<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconInfoBubble from './icons/IconInfoBubble.svelte';
	import IconInfoCircle from './icons/IconInfoCircle.svelte';
	interface Props {
		children?: Snippet;
	}
	let { children }: Props = $props();
</script>

<button
	type="button"
	class="h-[37px] w-[37px] tablet:w-12.5 tablet:h-12.5 bg-gray-bg flex aspect-square items-center justify-center rounded-md"
>
	<IconInfoCircle />
	{@render children?.()}
</button>

<style>
</style>
