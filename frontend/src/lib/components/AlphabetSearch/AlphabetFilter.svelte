<script lang="ts">
	import AlphabetLine from './AlphabetLine.svelte';
	import AlphaLink from './AlphaLink.svelte';
	import { englishAlphabetUpper, russianAlphabetUpper } from './constant';

	let {
		selectedValue = $bindable(),
		onClick,
		values
	}: { selectedValue: string; onClick?: () => void; values: any[] } = $props();
	let selectedName = $derived<string | undefined>(selectedValue);
</script>

<div class="custom-scrollbar flex max-w-full flex-col gap-1.75 overflow-x-auto pb-2.75">
	<AlphabetLine>
		{#each russianAlphabetUpper as char (char)}
			<AlphaLink
				name={char}
				{selectedName}
				onClick={() => {
					((selectedValue = char), onClick?.());
				}}
				disabled={!values.some((v) => v[0].toLowerCase() === char.toLowerCase())}
			/>
		{/each}
	</AlphabetLine>
	<AlphabetLine>
		{#each englishAlphabetUpper as char (char)}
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
		background: #dce9ff;
		border-radius: 2px;
		margin-top: 11px;
	}

	.custom-scrollbar:global(::-webkit-scrollbar-thumb) {
		background-color: var(--accent-blue, #007bff);
		border-radius: 6px;
	}
</style>
