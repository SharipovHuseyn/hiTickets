<script lang="ts">
	import type { Snippet } from 'svelte';
	import SectionRoot from './SectionRoot.svelte';

	let { children }: { children?: Snippet } = $props();
</script>

<div class="py-3.75 z-100 absolute top-24 w-full bg-menu-root-bg">
	<SectionRoot>
		<div class="grid grid-cols-2">
			<div class="bg-menu-section-bg">ОСНОВНОЕ МЕНЮ</div>
			<div class="grid-cols-1">
				<div class="bg-menu-section-bg">Будьте в курсе всех новостей!</div>
				<div class="bg-accent-blue">Нужна помощь?</div>
			</div>
		</div>
	</SectionRoot>
</div>

<style>
</style>
