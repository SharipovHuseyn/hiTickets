<script lang="ts">
	import IconMoon from '$lib/assets/figma/icons/IconMoon.svelte';
	import { mode, toggleMode } from 'mode-watcher';
	import { cn } from '$lib/utils';
	import { modalWindowsState } from '$lib/share.svelte';

	interface ThemeToggleProps {
		onclick?: () => void;
		class?: string;
		'aria-label'?: string;
	}

	let { class: className = '', 'aria-label': ariaLabel }: ThemeToggleProps = $props();
</script>

<button
	type="button"
	class={cn(
		'tablet:w-[50px] tablet:h-[50px] rounded-default desktop:h-10 desktop:w-10 flex h-10 w-10 cursor-pointer items-center justify-center border border-white/20 bg-transparent ',
		'transition-all duration-200 ease-in-out hover:border-white/30 hover:bg-white/10 active:bg-white/15',
		mode.current === 'dark' && 'bg-black/20',
		modalWindowsState.mainMenu.show && 'border-menu-text-variable/20 hover:border-menu-text-variable/30',
		className
	)}
	onclick={toggleMode}
	aria-label={ariaLabel ||
		(mode.current === 'light' ? 'Переключить на тёмную тему' : 'Переключить на светлую тему')}
>
	<IconMoon
		type={mode.current}
		colorPath={modalWindowsState.mainMenu.show ? 'var(--color-menu-text-variable)' : undefined}
	/>
</button>
