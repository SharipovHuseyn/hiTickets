<script lang="ts">
	import type { Component, Snippet } from 'svelte';
	import IconCheckmark from '../icons/IconCheckmark.svelte';
	import { fade, scale } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import { activeCurrency } from '$lib/share.svelte';
	import { initialCurrency, localStorageKeys } from '$lib/utils';
	import IconWIndowDragLine from '../icons/IconWIndowDragLine.svelte';
	import IconModalCloseX from '../icons/IconModalCloseX.svelte';
	import type { Currency } from '$lib/types';
	interface Props {
		currencies: { name: string; code: string; Icon: Component }[];
	}

	let { currencies }: Props = $props();

	let selectedCurrencyCode = $state<string>(initialCurrency.code);
  $inspect(activeCurrency)
	function handleSelectCurrency(currency: Currency) {
		if (!currency) return;

		selectedCurrencyCode = currency.code;

		if (activeCurrency && activeCurrency.value) {
			activeCurrency.value = currency;
			localStorage.setItem(localStorageKeys.currency, JSON.stringify(activeCurrency.value));
		}
	}
</script>

<!-- DESKTOP POPUP LIST -->
<div
	class="tablet:block tablet:right-0 tablet:top-12.5 tablet:w-86 absolute z-20 hidden w-full overflow-hidden rounded-sm bg-white text-sm"
	transition:fade={{ delay: 50, duration: 300 }}
>
	{@render modalContent()}
</div>

<!-- MOBILE MODAL FROM DOWN -->
<div
	id="currency-modal-backdrop"
	class="abolute tablet:hidden inset-0 z-20 block h-full w-full overflow-hidden"
>
	<div class="bottom-0 overflow-hidden rounded-t-sm bg-white">
		<!-- window tools -->
		<div class="h-6.25 flex">
			<IconWIndowDragLine class="self-center" />
			<IconModalCloseX class="self-end" />
		</div>
		<!-- window content -->
		<div></div>
	</div>
</div>

{#snippet modalContent()}
	<div class="py-3.25 flex items-center px-4">
		<label for="currency-selector">Валюта</label>
	</div>
	<ul id="currency-selector-list" role="listbox" aria-labelledby="currency-selector">
		{#each currencies as item, i}
			<li role="option" aria-selected={activeCurrency.value?.code ? 'true' : 'false'}>
				<button
					type="button"
					aria-label={item.name}
					onclick={() => handleSelectCurrency(item)}
					class="ps-3.25 pe-3.75 py-3.25 hover:bg-gray-bg flex h-full w-full items-center justify-between {selectedCurrencyCode === item.code ? 'bg-gray-bg' : ''}"
				>
					<div class="gap-3.25 flex items-center">
						<item.Icon aria-hidden="true" />
						<span class="text-nowrap {selectedCurrencyCode === item.code ? 'text-accent-blue' : ''}"
							>{item.name}</span
						>
					</div>
					<div class="gap-3.25 flex items-center">
						<span
							class="font-medium {selectedCurrencyCode === item.code
								? 'text-accent-blue'
								: 'text-gray-400'}">{item.code}</span
						>
						{#if selectedCurrencyCode === item.code}
							<IconCheckmark />
						{/if}
					</div>
				</button>
			</li>
		{/each}
	</ul>
{/snippet}

<style>
</style>
