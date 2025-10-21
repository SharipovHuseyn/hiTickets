<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import IconRocketUp from '$lib/components/icons/IconRocketUp.svelte';

	interface Props {
		children?: Snippet;
		className?: string;
	}

	let { children, className }: Props = $props();
</script>

<div class={cn('', className)}>
	{@render children?.()}
</div>

<div class="bg-white dark:bg-section-bg p-[15px] rounded-default">
	<h3 class="mb-5">Купить авиабилеты онлайн — быстрый поиск по всем авиакомпаниям</h3>
	<div class="mb-[30px] flex items-center justify-center gap-[19px]">
		<div
			class="rounded-default flex h-[44px] w-[47px] items-center justify-center bg-white shadow-xl"
		>
			<IconRocketUp />
		</div>
		<p>От надёжных партнёров и авиакомпаний</p>
	</div>
	<p class="mb-[15px]">
		Забронируйте авиабилеты дешево без скрытых комиссий. Наш сервис сравнивает цены от сотен
		авиакомпаний и агентств, помогая найти оптимальный вариант по маршруту, дате и бюджету.
		Мгновенное подтверждение бронирования и удобные фильтры делают планирование путешествия простым.
		Летайте чаще и выгодно с нашим умным поиском!
	</p>
	<a href="#" class="font-normal">Развернуть</a>
</div>
