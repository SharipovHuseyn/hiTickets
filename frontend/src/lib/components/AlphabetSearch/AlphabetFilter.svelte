<script lang="ts">
	import AlphabetLine from './AlphabetLine.svelte';
	import AlphaLink from './AlphaLink.svelte';
	import { englishAlphabetUpper, russianAlphabetUpper } from './constant';

	let { selectedValue = $bindable() }: { selectedValue: string } = $props();
	let selectedName = $derived<string | undefined>(selectedValue);
</script>

<div class="gap-1.75 flex flex-col max-w-full overflow-x-auto">
	<AlphabetLine>
		{#each russianAlphabetUpper as char}
			<AlphaLink name={char} {selectedName} onClick={() => selectedValue = char} />
		{/each}
	</AlphabetLine>
	<AlphabetLine>
		{#each englishAlphabetUpper as char}
			<AlphaLink name={char} {selectedName} onClick={() => selectedValue = char}/>
		{/each}
	</AlphabetLine>
</div>

<style>
</style>
