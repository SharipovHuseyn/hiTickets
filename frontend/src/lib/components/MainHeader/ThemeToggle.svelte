<script lang="ts">
	import IconMoon from '$lib/assets/figma/icons/IconMoon.svelte';
	import { toggleMode } from 'mode-watcher';

	interface ThemeToggleProps {
		/**
		 * Click handler for theme toggle
		 */
		onclick?: () => void;
		/**
		 * Additional CSS classes
		 */
		class?: string;
		/**
		 * Current theme mode ('dark' | 'light')
		 */
		theme?: 'dark' | 'light';
	}

	let { class: className = '', theme = 'light' }: ThemeToggleProps = $props();
</script>

<button
	type="button"
	class="flex items-center justify-center p-4 w-10 h-10 border border-white/20 rounded-[var(--radius-default)] bg-transparent cursor-pointer transition-all duration-200 ease-in-out hover:bg-white/10 hover:border-white/30 active:bg-white/15 tablet:w-[50px] tablet:h-[50px] {className}"
	onclick={toggleMode}
	aria-label={theme === 'light' ? 'Переключить на тёмную тему' : 'Переключить на светлую тему'}
>
	<IconMoon class="w-6 h-6 text-white" />
</button>
