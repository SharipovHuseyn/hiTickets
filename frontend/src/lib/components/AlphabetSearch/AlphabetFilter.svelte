<script lang="ts">
	import AlphabetLine from './AlphabetLine.svelte';
	import AlphaLink from './AlphaLink.svelte';
	import { englishAlphabetUpper, russianAlphabetUpper } from './constant';

	let { selectedValue = $bindable(), onClick }: { selectedValue: string; onClick?: () => void } =
		$props();
	let selectedName = $derived<string | undefined>(selectedValue);
</script>

<div class="gap-1.75 flex max-w-full flex-col overflow-x-auto">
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
</style>
