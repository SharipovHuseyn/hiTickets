<script lang="ts">
	import { page } from '$app/state';
	import IconQuestionBubbles from '$lib/assets/figma/icons/IconQuestionBubbles.svelte';
	import IconShield from '$lib/assets/figma/icons/IconShield.svelte';
	import IconWallet from '$lib/assets/figma/icons/IconWallet.svelte';
	import SearchFormDesktop from '$lib/components/SearchForm/SearchFormDesktop.svelte';
	import { cn } from '$lib/utils';
	import { SearchForm } from './SearchForm';


	interface Props {
		className?: string;
	}

	let { className }: Props = $props();
	
	// Получаем searchForm данные из page.data
	const searchFormData = $derived(page.data.searchForm);
</script>

<section
	class={cn(
		'desktop:max-w-[1200px] rounded-b-default relative mx-auto flex w-full bg-amber-700',
		className
	)}
>
	<div class="my-10 flex h-full flex-col justify-between bg-amber-400">
		<div class="mb-7.5 text-white">
			<h1 class="mb-[15px] text-[50px] font-semibold">Популярные направления для авиаперелётов</h1>
			<p>
				Выбирайте направление — мы покажем авиабилеты всех авиакомпаний. Найдите выгодный рейс за
				пару секунд. Укажите дату вылета и смотрите, где дешевле!
			</p>
		</div>
		<div>
			<SearchFormDesktop />
			<!-- <SearchForm from={searchFormData?.from} to={searchFormData?.to} /> -->

			<!-- TODO: Как именно или откуда берем данные о "часто ищут?" -->
			 <!-- TODO: Что происходит при клике на этот объект? -->
			<!-- <div class="mt-4 flex items-center gap-2.5 text-white">
				<span>Часто ищут</span>
				<div class="flex gap-2">
					<button type="button" class="rounded-[40px] border border-white/20 px-2.5 py-1 text-sm"
						>Москва — Астана</button
					>
					<button type="button" class="rounded-[40px] border border-white/20 px-2.5 py-1 text-sm"
						>Москва — Бангкок</button
					>
					<button type="button" class="rounded-[40px] border border-white/20 px-2.5 py-1 text-sm"
						>Москва — Париж</button
					>
				</div>
			</div> -->
		</div>
		<!-- benefits -->
		<div class="gap-12.5 mt-12 flex w-full text-white">
			<div class="flex gap-4">
				<IconShield />
				<div class="gap w-50 flex flex-col">
					<h6 class="text-base">Безопасная оплата</h6>
					<p class="text-[10px]">
						Оплатите билет любой картой (VISA, MasterCard, МИР, UnionPay и др.)
					</p>
				</div>
			</div>
			<div class="flex gap-4">
				<IconWallet />
				<div class="gap w-50 flex flex-col">
					<h6 class="text-base">Найдётся все!</h6>
					<p class="text-[10px]">Один поиск — 2000+ предложений от всех авиакомпаний</p>
				</div>
			</div>
			<div class="flex gap-4">
				<IconQuestionBubbles />
				<div class="gap w-50 flex flex-col">
					<h6 class="text-base">Гарантия лучшей цены</h6>
					<p class="text-[10px]">Мы предлагаем авиабилеты от 764 агенств</p>
				</div>
			</div>
		</div>
	</div>
</section>
