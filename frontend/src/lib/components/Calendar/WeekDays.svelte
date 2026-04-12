<script lang="ts">
	import { cn } from '$lib/utils';
	import { weekDays } from '$lib/utils/calendar';

	interface Props {
		locale: string;
		skeleton?: boolean;
	}

	let { locale = 'ru', skeleton = false }: Props = $props();
</script>

<div class="grid grid-cols-[repeat(7,75px)] gap-[9px] tablet:grid-cols-[repeat(7,128px)]">
	{#each weekDays[locale] as day (day)}
		<div
			class={cn(
				'grid h-[54px] w-[75px] grid-cols-1 place-items-center rounded-2xl bg-[#F7F8FA] tablet:w-32',
				skeleton && 'animate-pulse bg-white'
			)}
		>
			<span class="text-lg font-medium text-gray-500">{day}</span>
		</div>
	{/each}
</div>
