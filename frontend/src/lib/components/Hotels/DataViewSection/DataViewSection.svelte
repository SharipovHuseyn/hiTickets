<script lang="ts">
	import type { Snippet } from "svelte";


	interface Props {
		title?: string;
		children?: Snippet;
        onClick?: () => void;
        buttonName?: string;
	}
	let { title, children, onClick, buttonName }: Props = $props();
</script>

<div class="rounded-[15px] bg-white px-3.5">
	<!-- header -->
	<div class="py-3">
		<span class="text-[17px] font-semibold">{title}</span>
	</div>
	<!-- body -->
	{@render children?.()}
	<!-- footer -->
	<div class="py-3">
		<button onclick={onClick} class="h-10 flex items-center w-full justify-center gap-2 rounded-[10px] bg-[#EAF2FF] px-4 py-2 text-accent-blue">
			<span class="text-sm">{buttonName}</span>
		</button>
	</div>
</div>
