<script lang="ts">
	import { cn } from '$lib/utils';
	import IconArrowTopRight from '$lib/components/icons/IconArrowTopRight.svelte';

	interface City {
		name: string;
		href: string;
	}

	interface Props {
		name: string;
		href: string;
		imgSrc?: string;
		imgAlt?: string;
		cities?: City[];
		className?: string;
	}

	let { name, href, imgSrc, imgAlt, cities = [], className = '' }: Props = $props();
</script>

<div class={cn('flex flex-col overflow-hidden rounded-default bg-white', className)}>
	<!-- Country image -->
	<a
		{href}
		aria-label={`Отели в ${name}`}
		class="group relative block h-[160px] w-full overflow-hidden bg-gray-200"
	>
		<img
			src={imgSrc ?? '/country-placeholder.png'}
			alt={imgAlt ?? name}
			class="transition-default h-full w-full object-cover group-hover:scale-110"
		/>
		<div class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
		<h4 class="absolute bottom-3 left-3 text-white">{name}</h4>
	</a>

	<!-- Cities list -->
	<div class="flex flex-col px-4 py-3">
		<ul class="flex flex-col gap-1.5">
			{#each cities as city}
				<li>
					<a
						href={city.href}
						class="transition-default flex items-center justify-between text-sm text-gray-700 hover:text-accent-blue"
					>
						{city.name}
						<IconArrowTopRight class="size-3.5 shrink-0 opacity-50" />
					</a>
				</li>
			{/each}
		</ul>
		{#if href}
			<a
				{href}
				class="transition-default mt-3 flex items-center gap-1.5 text-sm font-medium text-accent-blue hover:text-hover-blue"
			>
				Все отели
				<IconArrowTopRight class="size-3.5" />
			</a>
		{/if}
	</div>
</div>
