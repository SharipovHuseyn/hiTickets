<script lang="ts">
	import AlphabetLine from './AlphabetLine.svelte';
	import AlphaLink from './AlphaLink.svelte';
	import { englishAlphabetUpper, russianAlphabetUpper } from './constant';

	let { selectedValue = $bindable(), onClick }: { selectedValue: string; onClick?: () => void } =
		$props();
	let selectedName = $derived<string | undefined>(selectedValue);
</script>

<div class="gap-1.75 flex max-w-full flex-col overflow-x-auto custom-scrollbar pb-2.75">
	<AlphabetLine>
		{#each russianAlphabetUpper as char}
			<AlphaLink
				name={char}
				{selectedName}
				onClick={() => {
					((selectedValue = char), onClick?.());
				}}
			/>
		{/each}
	</AlphabetLine>
	<AlphabetLine>
		{#each englishAlphabetUpper as char}
			<AlphaLink
				name={char}
				{selectedName}
				onClick={() => {
					((selectedValue = char), onClick?.());
				}}
			/>
		{/each}
	</AlphabetLine>
</div>

<style>
    .custom-scrollbar:global(::-webkit-scrollbar) {
        height: 4px; 
        width: 4px;
    }

    .custom-scrollbar:global(::-webkit-scrollbar-track) {
        background: #DCE9FF;
        border-radius: 2px;
		margin-top: 11px;
    }

    .custom-scrollbar:global(::-webkit-scrollbar-thumb) {
        background-color: var(--accent-blue, #007bff); 
        border-radius: 6px;
    }
</style>