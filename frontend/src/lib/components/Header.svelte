<script lang="ts">
	import MainHeader from './MainHeader/MainHeader.svelte';

	interface HeaderProps {
		currency?: string;
	}

	let { currency = 'RUB' }: HeaderProps = $props();

	// Handlers
	function handleMenuClick() {
		console.log('Menu clicked');
		// TODO: Open mobile menu
	}

	function handleLanguageClick() {
		console.log('Language selector clicked');
		// TODO: Open language/currency selector dropdown
	}
</script>

<MainHeader {currency} onMenuClick={handleMenuClick} onLanguageClick={handleLanguageClick} />
