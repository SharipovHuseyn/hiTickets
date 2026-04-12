<script lang="ts">
	import { modalWindowsState } from '$lib/share.svelte';
	import MainHeader from './MainHeader/MainHeader.svelte';

	// Handlers
	function handleMenuClick() {
		console.log('Menu clicked');
		// TODO: Open mobile menu
		modalWindowsState.mainMenu.show = !modalWindowsState.mainMenu.show;
	}

	function handleCurrencyTrigger() {
		modalWindowsState.currency.show = !modalWindowsState.currency.show;
	}
</script>

<MainHeader onMenuClick={handleMenuClick} onCurrencyClick={handleCurrencyTrigger} />
