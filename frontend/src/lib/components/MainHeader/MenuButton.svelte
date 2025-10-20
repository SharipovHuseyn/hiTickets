<script lang="ts">
	import IconMenu from '$lib/assets/figma/icons/IconMenu.svelte';

	interface MenuButtonProps {
		/**
		 * Click handler for menu button
		 */
		onclick?: () => void;
		/**
		 * Additional CSS classes
		 */
		class?: string;
		/**
		 * Show text label on desktop/tablet (default: false - mobile style)
		 */
		showLabel?: boolean;
	}

	let { onclick, class: className = '', showLabel = false }: MenuButtonProps = $props();
</script>

<button
	type="button"
	class="menu-button {className}"
	class:has-label={showLabel}
	{onclick}
	aria-label="Открыть меню"
>
	{#if showLabel}
		<span class="menu-label">Меню</span>
	{/if}
	<div class="menu-icon">
		<span class="line"></span>
		<span class="line"></span>
	</div>
</button>

<style>
	.menu-button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding: 14px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: var(--radius-default);
		background: transparent;
		cursor: pointer;
		transition: all 0.2s ease;
		height: 40px;
	}

	.menu-button:hover {
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.3);
	}

	.menu-button:active {
		background: rgba(255, 255, 255, 0.15);
	}

	.menu-label {
		font-family: var(--default-font-family);
		font-size: 16px;
		font-weight: 400;
		line-height: 1.4;
		color: var(--color-white);
		text-align: center;
	}

	.menu-icon {
		display: flex;
		flex-direction: column;
		gap: 7px;
		width: 28px;
	}

	.line {
		display: block;
		width: 100%;
		height: 2px;
		background-color: var(--color-white);
		border-radius: 10px;
		transition: all 0.3s ease;
	}

	/* Mobile version - no label, just icon */
	.menu-button:not(.has-label) {
		width: 46px;
		padding: 14px;
	}

	/* Desktop/Tablet version with label */
	.menu-button.has-label {
		padding: 9px 16px;
	}
</style>
