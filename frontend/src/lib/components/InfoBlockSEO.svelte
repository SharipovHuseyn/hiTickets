<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import IconRocketUp from '$lib/components/icons/IconRocketUp.svelte';
	import IconArrowBottom from './icons/IconArrowBottom.svelte';

	interface Props {
		children?: Snippet;
		className?: string;
	}

	let { children, className }: Props = $props();
	let isTextExpanded = $state<boolean>(false);
</script>

<div
	class={cn(
		'transition-default dark:bg-section-bg rounded-default desktop:flex desktop:gap-17 desktop:justify-between desktop:items-start desktop:py-8.75 desktop:px-10 tablet:p-7.5 p-3.75 bg-white',
		className
	)}
>
	{@render children?.()}
	<div class="basis-2/5 dark:text-white">
		<h3 class="mb-5" id="title-block-seo">
			Купить авиабилеты онлайн — быстрый поиск по всем авиакомпаниям
		</h3>
		<div class="mb-[30px] flex items-center justify-start gap-[19px]">
			<div
				class="rounded-default flex h-[44px] w-[47px] items-center justify-center bg-white shadow-xl"
			>
				<IconRocketUp />
			</div>
			<p>От надёжных партнёров и авиакомпаний</p>
		</div>
	</div>
	<div class="basis-3/5 dark:text-white">
		<p class={cn('transition-default mb-[15px]', !isTextExpanded && 'line-clamp-3')}>
			Забронируйте авиабилеты дешево без скрытых комиссий. Наш сервис сравнивает цены от сотен
			авиакомпаний и агентств, помогая найти оптимальный вариант по маршруту, дате и бюджету.
			Мгновенное подтверждение бронирования и удобные фильтры делают планирование путешествия
			простым. Летайте чаще и выгодно с нашим умным поиском!
		</p>
		<button
			type="button"
			onclick={() => (isTextExpanded = !isTextExpanded)}
			class="text-accent-blue items-center-safe gap-1.25 flex text-sm"
			><span>Развернуть</span><span class="transition-default {isTextExpanded ? 'rotate-180' : ''}">
				<IconArrowBottom />
			</span></button
		>
	</div>
</div>
