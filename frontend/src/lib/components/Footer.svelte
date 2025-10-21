<script lang="ts">
	import type { Snippet } from 'svelte';
	import IconArrowTopRight from './icons/IconArrowTopRight.svelte';
	import IconEnvelope from './icons/IconEnvelope.svelte';
	import IconTelegram from './icons/IconTelegram.svelte';
	import IconTelegramBig from './icons/IconTelegramBig.svelte';
	import IconInfoBubble from './icons/IconInfoBubble.svelte';
	import IconVK from './icons/IconVK.svelte';
	import IconDzen from './icons/IconDzen.svelte';
	import SectionRoot from './SectionRoot.svelte';

	let { children }: { children?: Snippet } = $props();

	const flights = {
		title: 'Авиабилеты',
		items: ['Авиакомпании', 'Страны', 'Города', 'Аэропорты', 'Маршруты']
	};
	const hotels = { title: 'Отели', items: ['Отели по странам', 'Отели по городам'] };
	const trains = { title: 'Ж/Д билеты', items: ['Поезда', 'Маршруты', 'Вокзалы'] };
	const busses = { title: 'Автобусы', items: ['Маршруты'] };
	const howtogo = { title: 'Как добраться?', items: ['Маршруты'] };
	const usefull = {
		title: 'Полезное',
		items: [
			'О сервисе',
			'Реклама',
			'Журнал',
			'Способы оплаты',
			'Вакансии',
			'Наши партнёры',
			'Контакты'
		]
	};
	const fullMenu = [flights, hotels, trains, busses, howtogo, usefull];
</script>

<footer
	class="bg-footer-bg 
	tablet:px-4.75 tablet:pt-4.75
	desktop:px-0 desktop:pt-12.25 desktop:pb-10.25
	flex flex-col gap-2.5 px-4 pb-0 pt-4"
>
	<SectionRoot>
		<div class="desktop:p-7.5"></div>
	</SectionRoot>

	<!-- SUBSCRIBE TO NEWS -->
	<div class="bg-footer-section-bg rounded-default p-5">
		<h2 class="mb-[14px] text-white">Будьте в курсе всех новостей!</h2>
		<form action="" method="post" class="relative mb-10 w-full">
			<input
				class="rounded-default w-fulls h-[59px] py-[7px] pe-[7px] ps-[27px]"
				type="email"
				name="email"
				id="email"
				placeholder="Введите ваш email"
			/>
			<button
				type="submit"
				class="bg-accent-blue rounded-small top-1/2e sitems-center absolute right-[7px] flex h-[45px] w-[61px] -translate-y-1/2 justify-center"
				><IconArrowTopRight color="white" /></button
			>
		</form>
		<!-- icons -->
		<div class="flex gap-5">
			<IconTelegramBig />
			<IconVK />
			<IconDzen />
		</div>
	</div>
	<!-- IMPORTANT -->
	<div class="bg-footer-section-bg rounded-[13px] p-5">
		<h2 class="mb-4 inline-flex items-center gap-[11px] text-white"><IconInfoBubble /> Важно</h2>
		<p class="text-white">
			Сервис не осуществляет продажу билетов и не является перевозчиком или туроператором. Вся
			информация на сайте предоставляется исключительно в ознакомительных целях и не является
			публичной офертой. Мы сотрудничаем с официальными партнёрами и агрегаторами, предоставляя
			удобный инструмент для поиска билетов, отелей и трансферов. Окончательное оформление, покупка
			и оплата происходят на сайтах наших партнёров.
		</p>
	</div>
	<!-- LOGO -->
	<div class="bg-footer-section-bg rounded-[13px] p-5">
		<h2 class="mb-5 text-white">LOGO</h2>
		<div class="flex flex-col gap-4">
			<a href="/" class="flex items-center gap-3 text-lg font-normal text-white"
				><IconTelegramBig class="h-[39px] w-[39px]" /> Telegram-бот</a
			>
			<a href="/" class="flex items-center gap-3 text-lg font-normal text-white"
				><IconEnvelope class="h-[39px] w-[39px]" /> hello@gettrip.com</a
			>
		</div>
	</div>
	<!-- copyright -->
	<p>
		© 2019-2025 Gettrip. При цитировании материалов gettrip.com ссылка на сайт обязательна.
		Используя данный веб-сайт, Вы соглашаетесь с тем, что мы сохраняем и используем cookies на Вашем
		устройстве. Политика cookies.
	</p>
	<!-- rules -->
	<div class="flex flex-col">
		<div
			class="-mx-4 inline-flex items-center justify-center gap-2.5 border-y border-y-white/30 p-[19px] text-white"
		>
			Политика конфиденциальности
			<IconArrowTopRight color="var(--color-white)" class="h-[15px] w-[15px]" />
		</div>
		<div
			class="-mx-4 inline-flex items-center justify-center gap-2.5 border-y border-y-white/30 p-[19px] text-white"
		>
			Правила использования
			<IconArrowTopRight color="var(--color-white)" class="h-[15px] w-[15px]" />
		</div>
	</div>
</footer>
