<script lang="ts">
	import {
		fetchHotelsAutocomplete,
		type HotelsAutocompleteItem
	} from '$lib/api/hotels-autocomplete-client';
	import { cn } from '$lib/utils';
	import { clickOutside } from '$lib/utils/clickOutside';
	import { browser } from '$app/environment';

	const TAG = '[HotelsAutocomplete]';

	import type { Snippet } from 'svelte';

	interface Props {
		/** Display value (city/hotel name) */
		value: string;
		/** Selected city IATA code or region id (stringified) — cleared while typing */
		cityCode: string;
		/** Type of selection: 'hotel' or 'region' */
		kind: 'hotel' | 'region' | '';
		placeholder?: string;
		/** Called when the user picks an item from the dropdown */
		onselect: (city: {
			name: string;
			code: string;
			countryName: string;
			kind: 'hotel' | 'region';
		}) => void;
		/** Class for the wrapper div */
		className?: string;
		/** Class for the input element */
		inputClassName?: string;
		/** Optional icon snippet to render inside the input wrapper */
		icon?: Snippet;
	}

	let {
		value = $bindable(),
		cityCode = $bindable(),
		kind = $bindable(),
		placeholder = 'Куда хотите поехать?',
		onselect,
		className = '',
		inputClassName = '',
		icon
	}: Props = $props();

	// ── State ─────────────────────────────────────────────────────────────────
	let results = $state<HotelsAutocompleteItem[]>([]);
	let loading = $state(false);
	let error = $state<string | null>(null);
	let searched = $state(false);
	let selectedIndex = $state(-1);
	let open = $state(false);

	// ── Debounce / abort infra ────────────────────────────────────────────────
	let debounceTimer: ReturnType<typeof setTimeout> | null = null;
	let abortController: AbortController | null = null;
	const DEBOUNCE_MS = 300;
	const MIN_LENGTH = 2;

	function cancelPending() {
		if (debounceTimer) {
			clearTimeout(debounceTimer);
			debounceTimer = null;
		}
		if (abortController) {
			abortController.abort();
			abortController = null;
		}
	}

	// ── Search ────────────────────────────────────────────────────────────────
	async function search(term: string) {
		console.log(`${TAG} search called, term="${term}"`);
		cancelPending();
		selectedIndex = -1;

		if (!term || term.length < MIN_LENGTH) {
			console.log(`${TAG} term too short, clearing results`);
			results = [];
			loading = false;
			error = null;
			searched = false;
			open = false;
			return;
		}

		loading = true;
		error = null;
		open = true;

		debounceTimer = setTimeout(async () => {
			if (!browser) {
				console.log(`${TAG} not in browser, skipping fetch`);
				return;
			}

			abortController = new AbortController();
			console.log(`${TAG} debounce fired, calling fetchHotelsAutocomplete for "${term}"`);

			try {
				const data = await fetchHotelsAutocomplete(term, 'ru', abortController.signal);
				console.log(
					`${TAG} got ${data.items.length} items (${data.regions.length} regions, ${data.hotels.length} hotels)`
				);
				results = data.items;
				error = null;
				searched = true;
			} catch (err) {
				if (err instanceof Error && err.name === 'AbortError') {
					console.log(`${TAG} fetch aborted`);
					return;
				}
				console.error(`${TAG} search error:`, err);
				error = err instanceof Error ? err.message : 'Ошибка поиска';
				results = [];
				searched = true;
			} finally {
				loading = false;
				abortController = null;
			}
		}, DEBOUNCE_MS);
	}

	// ── Handlers ──────────────────────────────────────────────────────────────
	function handleInput(e: Event) {
		const term = (e.target as HTMLInputElement).value;
		console.log(`${TAG} handleInput, term="${term}"`);
		value = term;
		cityCode = '';
		kind = '';
		search(term);
	}

	function handleSelect(item: HotelsAutocompleteItem) {
		console.log(`${TAG} handleSelect, kind=${item.kind}, name="${item.name}"`);
		value = item.name;
		cityCode = item.kind === 'hotel' ? String(item.hid) : item.id;
		kind = item.kind;
		open = false;
		cancelPending();
		results = [];
		searched = false;

		onselect({
			name: item.name,
			code: cityCode,
			countryName: item.kind === 'region' ? item.countryCode : '',
			kind: item.kind
		});
	}

	function handleFocus() {
		if (results.length > 0) {
			console.log(`${TAG} handleFocus, reopening dropdown`);
			open = true;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!open) return;

		if (e.key === 'ArrowDown') {
			e.preventDefault();
			selectedIndex = Math.min(selectedIndex + 1, results.length - 1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			selectedIndex = Math.max(selectedIndex - 1, 0);
		} else if (e.key === 'Enter' && selectedIndex >= 0 && selectedIndex < results.length) {
			e.preventDefault();
			handleSelect(results[selectedIndex]);
		} else if (e.key === 'Escape') {
			open = false;
		}
	}
</script>

<div class={cn('relative', className)} use:clickOutside={() => (open = false)}>
	<input
		type="text"
		{value}
		{placeholder}
		oninput={handleInput}
		onfocus={handleFocus}
		onkeydown={handleKeydown}
		autocomplete="off"
		class={cn(
			'h-full w-full rounded-[9px] border-none px-4 text-[14px] text-base-text-color placeholder:text-gray-400 focus:outline-none desktop:text-[16px]',
			inputClassName
		)}
	/>
	{#if icon}
		{@render icon()}
	{/if}

	{#if open && (results.length > 0 || searched)}
		<div
			class="absolute top-full right-0 left-0 z-50 mt-1 overflow-hidden rounded-[9px] bg-white shadow-lg"
		>
			{#if loading}
				<div class="flex items-center gap-3 px-5 py-4">
					<div
						class="size-4 animate-spin rounded-full border-2 border-accent-blue border-t-transparent"
					></div>
					<span class="text-13 text-gray-400">Поиск...</span>
				</div>
			{:else if error}
				<div class="px-5 py-4">
					<p class="text-13 text-red-500">{error}</p>
				</div>
			{:else if results.length === 0 && searched}
				<div class="px-5 py-4">
					<p class="text-13 text-gray-400">Ничего не найдено</p>
				</div>
			{:else}
				<div class="max-h-[300px] overflow-y-auto">
					{#each results as item, i (item.kind + ':' + item.id)}
						<button
							type="button"
							class={cn(
								'flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[#F4F4F4]',
								i === selectedIndex && 'bg-[#F4F4F4]'
							)}
							onclick={() => handleSelect(item)}
						>
							<!-- Icon: building for hotel, map-pin for region -->
							{#if item.kind === 'hotel'}
								<svg
									width="20"
									height="20"
									viewBox="0 0 24 24"
									fill="none"
									class="shrink-0 text-gray-400"
								>
									<path
										d="M7 13c1.66 0 3-1.34 3-3S8.66 7 7 7s-3 1.34-3 3 1.34 3 3 3zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9c0-2.21-1.79-4-4-4z"
										fill="currentColor"
									/>
								</svg>
							{:else}
								<svg
									width="20"
									height="20"
									viewBox="0 0 24 24"
									fill="none"
									class="shrink-0 text-gray-400"
								>
									<path
										d="M15 11V5l-3-3-3 3v2H3v14h18V11h-6zm-8 8H5v-2h2v2zm0-4H5v-2h2v2zm0-4H5V9h2v2zm6 8h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V9h2v2zm0-4h-2V5h2v2zm6 12h-2v-2h2v2zm0-4h-2v-2h2v2z"
										fill="currentColor"
									/>
								</svg>
							{/if}

							<div class="min-w-0 flex-1">
								<p class="truncate text-[14px] text-[#1D1D1B]">{item.name}</p>
								<p class="truncate text-[12px] text-gray-400">
									{#if item.kind === 'region'}
										{item.type}{item.countryCode ? ` · ${item.countryCode}` : ''}
									{:else}
										Отель
									{/if}
								</p>
							</div>

							{#if item.kind === 'region'}
								<span class="shrink-0 text-[12px] font-medium text-accent-blue">
									{item.type}
								</span>
							{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
