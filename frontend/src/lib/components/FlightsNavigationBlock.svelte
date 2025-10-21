<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import BaseButton from './BaseButton.svelte';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';

	interface Props {
		children?: Snippet;
		className?: string;
	}

	let { children, className }: Props = $props();

	const countries = ['Турция', 'Таиланд', 'Италия', 'Франция', 'Германия', 'Чехия', 'Греция'];
	const cities = ['Москва', 'Санкт-Петербург', 'Пхукет', 'Шанхай', 'Анталия', 'Стамбул', 'Сеул'];
	const airlines = [
		'Аэрофлот',
		'S7 Airlines',
		'Emirates',
		'Qatar Airways',
		'flydubai',
		'Turkish Airlines',
		'Победа'
	];
	const airports = [
		'Шереметьево',
		'Домодедово',
		'Внуково',
		'Жуковский',
		'Пулково',
		'Кольцово',
		'Пашковский'
	];
	const routes = [
		'Москва - Сочи',
		'Москва - Новосибирск',
		'Москва - Калининград',
		'Москва - Астана',
		'Москва - Махачкала',
		'Москва - Ереван',
		'Москва - Анталия'
	];
</script>

<div
	class={cn(
		'tablet:p-7.5 desktop:px-10 desktop:py-8.75 rounded-default bg-white dark:bg-section-bg px-4 py-5',
		className
	)}
>
	<h2 class="desktop:pb-6.25 desktop:mb-6.25 desktop:border-b desktop:border-b-gray-border">
		Навигация по авиаперелетам
	</h2>
	{@render children?.()}
	<div class="flex items-start justify-between">
		{@render linkList(countries, 'Все страны', '/')}
		{@render linkList(cities, 'Все города', '/')}
		{@render linkList(airlines, 'Все авиакомпании', '/')}
		{@render linkList(airports, 'Все аэропорты', '/')}
		{@render linkList(routes, 'Все маршруты', '/')}
	</div>
</div>

{#snippet linkList(values: string[], btnTitle: string, href: string)}
	<div>
		<ul class="space-y-5">
			{#each values as item}
				<li><a href="/" class="text-sm font-normal">{item}</a></li>
			{/each}
			<li>
				<BaseButton type="link" {href} className="flex gap-1.5"
					>{btnTitle}<IconArrowTopRight class="w-4.25 h-4.25" /></BaseButton
				>
			</li>
		</ul>
	</div>
{/snippet}
