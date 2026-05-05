<script lang="ts">
	import type { Pathname } from '$app/types';
	import { resolve } from '$app/paths';
	import { cn } from '$lib/utils';

	interface City {
		name: string;
		href: Pathname;
	}

	interface Props {
		name: string;
		href: Pathname;
		imgSrc?: string;
		imgAlt?: string;
		cities?: City[];
		className?: string;
	}

	let { name, href, imgSrc, imgAlt, cities = [], className = '' }: Props = $props();
</script>

<div class={cn('flex w-[288px] flex-col rounded-[13px] bg-section-bg', className)}>
	<!-- Image section -->
	<div class="group relative h-[150px] w-full shrink-0 overflow-hidden rounded-[13px]">
		<img
			src={imgSrc ?? '/country-placeholder.png'}
			alt={imgAlt ?? name}
			class="transition-default h-full w-full object-cover group-hover:scale-110"
		/>
		<div class="absolute inset-0 bg-linear-to-t from-black/50 to-transparent"></div>
		<h4 class="absolute bottom-3 left-[13px] text-22 font-medium text-white">Отели в {name}</h4>
	</div>

	<!-- Cities list -->
	<div class="flex min-h-[290px] flex-col px-[15px]">
		<ul class="flex flex-col">
			{#each cities.slice(0, 5) as city (city.href)}
				<li class="border-b border-gray-border last:border-0">
					<a
						href={resolve(city.href as any)}
						class="transition-default p2 flex h-[58px] items-center justify-between text-base-text-color hover:text-accent-blue"
					>
						Отели в {city.name}
						<svg
							width="19"
							height="19"
							viewBox="0 0 19 19"
							fill="none"
							class="shrink-0 text-gray-500"
						>
							<path
								d="M7 5L12 9.5L7 14"
								stroke="currentColor"
								stroke-width="1.5"
								stroke-linecap="round"
								stroke-linejoin="round"
							/>
						</svg>
					</a>
				</li>
			{/each}
		</ul>
	</div>

	<!-- Bottom link -->
	<a
		href={resolve(href as any)}
		class="card-bottom-action transition-default p2 flex h-[49px] w-full shrink-0 items-center justify-center rounded-[9px] bg-section-bg font-medium text-accent-blue hover:text-hover-blue"
	>
		Отели {name}
	</a>
</div>
