<script lang="ts">
	import MainHeader from './MainHeader/MainHeader.svelte';

	interface HeaderProps {
		theme?: 'dark' | 'light';
		currency?: string;
	}

	let { theme = 'light', currency = 'RUB' }: HeaderProps = $props();

	// State for theme (could be connected to global store)
	let currentTheme = $state(theme);

	// Handlers
	function handleMenuClick() {
		console.log('Menu clicked');
		// TODO: Open mobile menu
	}

	function handleLanguageClick() {
		console.log('Language selector clicked');
		// TODO: Open language/currency selector dropdown
	}

	function handleThemeClick() {
		console.log('Theme toggle clicked');
		currentTheme = currentTheme === 'light' ? 'dark' : 'light';
		// TODO: Apply theme to document/store
	}
</script>

<MainHeader
	theme={currentTheme}
	{currency}
	onMenuClick={handleMenuClick}
	onLanguageClick={handleLanguageClick}
	onThemeClick={handleThemeClick}
/>

<style>
</style>
