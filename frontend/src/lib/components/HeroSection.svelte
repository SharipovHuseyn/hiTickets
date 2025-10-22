<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';
	import { SearchForm } from './SearchForm';
	import IconShield from '$lib/assets/figma/icons/IconShield.svelte';
	import IconWallet from '$lib/assets/figma/icons/IconWallet.svelte';
	import IconQuestionBubbles from '$lib/assets/figma/icons/IconQuestionBubbles.svelte';

	interface Props {
		children?: Snippet;
		className?: string;
	}

	let { children, className }: Props = $props();
</script>

<section class={cn('desktop:max-w-[1200px] rounded-b-default relative mx-auto flex w-full bg-amber-700', className)}>
	<div class="flex flex-col justify-between h-full bg-amber-400 my-10">
		<div class="text-white mb-7.5">
			<h1 class="text-[50px] font-semibold mb-[15px]">Популярные направления для авиаперелётов</h1>
			<p>
				Выбирайте направление — мы покажем авиабилеты всех авиакомпаний. Найдите выгодный рейс за
				пару секунд. Укажите дату вылета и смотрите, где дешевле!
			</p>
		</div>
		<div>
			<SearchForm />
			<div class="mt-4 flex items-center gap-2.5 text-white">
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
			</div>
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
