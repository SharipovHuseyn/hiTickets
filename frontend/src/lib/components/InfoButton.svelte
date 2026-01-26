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
	class="flex aspect-square h-[37px] w-[37px] items-center justify-center rounded-md bg-gray-bg tablet:h-12.5 tablet:w-12.5"
>
	<IconInfoCircle />
	{@render children?.()}
</button>

<style>
</style>
