<script lang="ts">
	import IconRussiaFlag from '$lib/assets/figma/icons/IconRussiaFlag.svelte';

	interface LanguageSelectorProps {
		/**
		 * Click handler for language selector
		 */
		onclick?: () => void;
		/**
		 * Additional CSS classes
		 */
		class?: string;
		/**
		 * Current currency code (e.g., "RUB", "USD")
		 */
		currency?: string;
	}

	let { onclick, class: className = '', currency = 'RUB' }: LanguageSelectorProps = $props();
</script>

<button
	type="button"
	class="language-selector {className}"
	{onclick}
	aria-label="Выбрать язык и валюту"
>
	<IconRussiaFlag class="flag-icon" />
	<span class="currency">{currency}</span>
</button>

<style>
	.language-selector {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 7px;
		padding: 0 14px;
		height: 40px;
		width: 77px;
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: var(--radius-default);
		background: transparent;
		cursor: pointer;
		transition: all 0.2s ease;
	}

	.language-selector:hover {
		background: rgba(255, 255, 255, 0.1);
		border-color: rgba(255, 255, 255, 0.3);
	}

	.language-selector:active {
		background: rgba(255, 255, 255, 0.15);
	}

	.language-selector :global(.flag-icon) {
		width: 16px;
		height: 16px;
		flex-shrink: 0;
	}

	.currency {
		font-family: var(--default-font-family);
		font-size: 14px;
		font-weight: 400;
		line-height: 1.4;
		color: var(--color-white);
		text-align: center;
	}
</style>
