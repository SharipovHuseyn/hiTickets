<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { activeCurrency, activeLocale, modalWindowsState } from '$lib/share.svelte';
	import type { Currency, Locale } from '$lib/types';
	import { languageData, localStorageKeys } from '$lib/utils';
	import { type Component } from 'svelte';
	import { fade } from 'svelte/transition';
	import IconCheckmark from '../icons/IconCheckmark.svelte';
	import IconModalCloseX from '../icons/IconModalCloseX.svelte';
	import IconWIndowDragLine from '../icons/IconWIndowDragLine.svelte';

	interface Props {
		currencies: (Currency & { Icon: Component })[];
	}

	let { currencies }: Props = $props();

	let currencyModal = $state<HTMLDivElement | undefined>();

	const setPrefCookie = (name: string, value: string) => {
		const secure = location.protocol === 'https:' ? '; Secure' : '';
		document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
	};

	async function handleSelectCurrency(currency: Currency) {
		if (!currency) return;
		activeCurrency.value = currency;
		modalWindowsState.currency.show = false;
		localStorage.setItem(localStorageKeys.currency, activeCurrency.value.code);
		setPrefCookie('currency', activeCurrency.value.code);
		await invalidateAll();
	}

	async function handleSelectLocale(locale: Locale) {
		if (!locale) return;
		activeLocale.value = locale;
		localStorage.setItem(localStorageKeys.locale, activeLocale.value.code);
		setPrefCookie('locale', activeLocale.value.code);
		await invalidateAll();
	}
</script>

<!-- DESKTOP POPUP LIST -->
<div
	class="absolute z-120 hidden w-full overflow-hidden rounded-sm bg-gray-bg text-sm tablet:top-12.5 tablet:right-0 tablet:block tablet:w-86"
	transition:fade={{ delay: 50, duration: 300 }}
>
	{@render modalContent()}
</div>

<!-- MOBILE MODAL FROM DOWN -->
<div
	role="dialog"
	id="currency-modal-backdrop"
	class="fixed inset-0 z-20 h-screen w-screen bg-black/60 tablet:hidden"
	tabindex="0"
	onclick={(e) => {
		e.stopPropagation();
		modalWindowsState.currency.show = false;
	}}
	onkeydown={() => console.log('key down')}
>
	<div
		bind:this={currencyModal}
		class="absolute right-0 bottom-0 left-0 z-30 w-full max-w-full"
		transition:fade={{ delay: 50, duration: 300 }}
	>
		<!-- window tools -->
		<div class="right-0 bottom-0 left-0 w-full max-w-full rounded-t-sm bg-white">
			<div class="flex h-6.25 items-center justify-center">
				<IconWIndowDragLine aria-hidden="true" />
			</div>
			<button
				type="button"
				aria-label="Закрыть модальное окно"
				onclick={() => (modalWindowsState.currency.show = false)}
			>
				<IconModalCloseX class="absolute top-2 right-2" />
			</button>
			<!-- window content -->
			<div class="w-full">
				{@render modalContent()}
			</div>
		</div>
	</div>
</div>

{#snippet modalContent()}
	<div class="flex items-center px-4 py-3.25">
		<label for="currency-selector" class="text-base-text-color">Валюта</label>
	</div>
	<ul id="currency-selector-list" role="listbox" aria-labelledby="currency-selector">
		{#each currencies as item, i}
			<li role="option" aria-selected={activeCurrency.value?.code ? 'true' : 'false'}>
				<button
					type="button"
					aria-label={item.name}
					onclick={() => handleSelectCurrency(item)}
					class="flex h-full w-full items-center justify-between py-3.25 ps-3.25 pe-3.75 hover:bg-hover-lang-selector-bg {activeCurrency
						.value?.code === item.code
						? 'bg-active-lang-selector-bg'
						: ''}"
				>
					<div class="flex items-center gap-3.25">
						<item.Icon aria-hidden="true" />
						<span
							class="text-nowrap {activeCurrency.value?.code === item.code
								? 'text-accent-blue'
								: 'text-base-text-color'}">{item.name}</span
						>
					</div>
					<div class="flex items-center gap-3.25">
						<span
							class="font-medium {activeCurrency.value?.code === item.code
								? 'text-accent-blue'
								: 'text-gray-400'}">{item.code}</span
						>
						{#if activeCurrency.value?.code === item.code}
							<IconCheckmark />
						{/if}
					</div>
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

{#snippet languageList()}
	<div class="flex items-center px-4 py-3.25">
		<label for="locale-selector" class="text-base-text-color">Язык</label>
	</div>
	<ul id="locale-selector-list" role="listbox" aria-labelledby="locale-selector">
		{#each languageData as item}
			<li role="option" aria-selected={activeLocale.value?.code ? 'true' : 'false'}>
				<button
					type="button"
					aria-label={item.name}
					onclick={() => handleSelectLocale(item)}
					class="flex h-full w-full items-center justify-between py-3.25 ps-3.25 pe-3.75 hover:bg-hover-lang-selector-bg {activeLocale
						.value?.code === item.code
						? 'bg-active-lang-selector-bg'
						: ''}"
				>
					<span
						class="text-nowrap {activeLocale.value?.code === item.code
							? 'text-accent-blue'
							: 'text-base-text-color'}">{item.name}</span
					>
					<span
						class="font-medium {activeLocale.value?.code === item.code
							? 'text-accent-blue'
							: 'text-gray-400'}">{item.code.toUpperCase()}</span
					>
				</button>
			</li>
		{/each}
	</ul>
{/snippet}
