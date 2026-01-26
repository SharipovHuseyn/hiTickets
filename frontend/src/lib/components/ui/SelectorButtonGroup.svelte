<script lang="ts">
	import { cn } from '$lib/utils';

	interface Props {
		activeMode?: string;
		buttons: { label: string; value: string }[];
		setMode?: (mode: string) => void;
	}

	let { activeMode = $bindable(), buttons, setMode }: Props = $props();
	const handleSelect = (value: string) => {
		activeMode = value;
		setMode?.(value);
	};
</script>

<div class="mb-7.5 grid max-w-full place-items-center overflow-x-auto tablet:overflow-auto">
	<div class="mb-2 flex justify-center gap-2.5" role="radiogroup" aria-label="Фильтр рейсов">
		{#each buttons as button (button.value)}
			<button
				type="button"
				role="radio"
				aria-checked={activeMode === button.value}
				onclick={() => handleSelect(button.value)}
				class={cn(
					'transition-default h-10 rounded-default border px-4.5 whitespace-nowrap',
					'hover:border-blue-stroke hover:bg-selected-blue hover:text-accent-blue',
					activeMode === button.value
						? 'border-blue-stroke bg-selected-blue text-accent-blue'
						: 'border-white bg-white'
				)}
			>
				{button.label}
			</button>
		{/each}
	</div>
</div>
