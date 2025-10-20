<script lang="ts">
	import IconMoon from '$lib/assets/figma/icons/IconMoon.svelte';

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

	let { onclick, class: className = '', theme = 'light' }: ThemeToggleProps = $props();
</script>

<button
	type="button"
	class="theme-toggle {className}"
	{onclick}
	aria-label={theme === 'light' ? 'Переключить на тёмную тему' : 'Переключить на светлую тему'}
>
	<IconMoon class="theme-icon" />
</button>

<style>
	.theme-toggle {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 16px;
		width: 40px;
		height: 40px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: var(--radius-default);
		background: transparent;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.theme-toggle:hover {
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.3);
	}

	.theme-toggle:active {
		background: rgba(255, 255, 255, 0.15);
	}

	.theme-toggle :global(.theme-icon) {
		width: 24px;
		height: 24px;
		color: var(--color-white);
	}

	/* Tablet/Desktop: increase size to 50px */
	@media (min-width: 768px) {
		.theme-toggle {
			width: 50px;
			height: 50px;
		}
	}
</style>
