<script lang="ts">
	import { modalWindowsState } from '$lib/share.svelte';
	import MainHeader from './MainHeader/MainHeader.svelte';

	interface HeaderProps {
		currency?: string;
	}

	let { currency = 'RUB' }: HeaderProps = $props();

	// Handlers
	function handleMenuClick() {
		console.log('Menu clicked');
		// TODO: Open mobile menu
		modalWindowsState.mainMenu.show = !modalWindowsState.mainMenu.show;
	}

	function handleCurrencyTrigger() {
		modalWindowsState.currency.show = !modalWindowsState.currency.show;
	}

	function handleLanguageClick() {
		console.log('Language selector clicked');
		// TODO: Open language/currency selector dropdown
	}
</script>

<MainHeader onMenuClick={handleMenuClick} onCurrencyClick={handleCurrencyTrigger} />
