<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<button
	type="button"
	class="top-[20px] left-[20px] flex h-[65px] w-[164px] items-center justify-center gap-[10px] rounded-[9px] border p-[16px_43px]"
>
	{@render children()}
</button>
