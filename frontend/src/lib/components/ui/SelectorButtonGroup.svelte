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

<div class="mb-7.5 tablet:overflow-auto grid max-w-full place-items-center overflow-x-auto">
	<div class="flex justify-center gap-2.5 mb-2" role="radiogroup" aria-label="Фильтр рейсов">
		{#each buttons as button (button.value)}
			<button
				type="button"
				role="radio"
				aria-checked={activeMode === button.value}
				onclick={() => handleSelect(button.value)}
				class={cn(
					'rounded-default transition-default px-4.5 h-10 border whitespace-nowrap',
					'hover:text-accent-blue hover:bg-selected-blue hover:border-blue-stroke',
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
