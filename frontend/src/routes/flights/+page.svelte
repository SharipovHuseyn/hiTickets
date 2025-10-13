<script lang="ts">
	import IconAirplaneBig from '$lib/components/icons/IconAirplaneBig.svelte';
	import IconBreifcaseBig from '$lib/components/icons/IconBreifcaseBig.svelte';
	import IconStarWithMark from '$lib/components/icons/IconStarWithMark.svelte';
	import IconArrowRight from '$lib/components/icons/IconArrowRight.svelte';
	import { slide } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import IconArrowBottom from '$lib/components/icons/IconArrowBottom.svelte';
	import IconTelegram from '$lib/components/icons/IconTelegram.svelte';
	import IconBigSuites from '$lib/components/icons/IconBigSuites.svelte';
	import IconRocketUp from '$lib/components/icons/IconRocketUp.svelte';

	let visibleQuestion = $state<string | number | null>(null);
	const cardsData = [
		{
			title: 'Надёжные авиабилеты',
			description: 'Билеты от проверенных авиакомпаний и партнёров по России и за рубежом',
			icon: IconAirplaneBig,
			link: { title: 'Найти билеты', url: '/' }
		},
		{
			title: 'Всё прозрачно — никаких неожиданностей',
			description: 'Условия перелёта: цена, багаж, обмен и возврат — сразу в описании',
			icon: IconBreifcaseBig,
			link: { title: null, url: null }
		},
		{
			title: 'Честные цены без переплат',
			description: 'Планируйте поездку легко — финальная стоимость известна сразу, без комиссий',
			icon: IconStarWithMark,
			link: { title: null, url: null }
		}
	];

	const popularDirections = [
		'Любые',
		'На море',
		'В горы',
		'Без визы',
		'По Европе',
		'По России',
		'По Азии',
		'С детьми'
	];
	const blogCategories = [
		'Советы путешественникам',
		'Визы',
		'Куда поехать',
		'Про города',
		'Новости',
		'Правила въезда',
		'Нормы багажа'
	];

	const countryCards = [
		{ name: 'Польша', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Таиланд', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Китай', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Беларусь', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Все страны', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Сингапур', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Бразилия', price: '9 475', img: '/country-placeholder.png' },
		{ name: 'Бангкок', price: '9 475', img: '/country-placeholder.png' }
	];

	const qa = [
		{
			id: 0,
			title: 'Что произойдет, когда я забронирую авиабилет?',
			content:
				"Во-первых, система бронирования авиакомпании или агентства проверяет наличие свободных мест на выбранном рейсе по указанному тарифу. Если места есть, система временно 'блокирует' одно из них для вас, чтобы его не смог купить кто-то другой в течение ограниченного времени (обычно от нескольких минут до нескольких часов, в зависимости от правил тарифа). Затем вам предоставляется возможность ввести личные данные пассажира (имя, фамилию, дату рождения, номер паспорта и т.д.). Крайне важно проверить эти данные на этом этапе, так как после оплаты исправление ошибок часто бывает платным или невозможным."
		},
		{
			id: 1,
			title: 'Что произойдет, когда я забронирую авиабилет?',
			content:
				"Во-первых, система бронирования авиакомпании или агентства проверяет наличие свободных мест на выбранном рейсе по указанному тарифу. Если места есть, система временно 'блокирует' одно из них для вас, чтобы его не смог купить кто-то другой в течение ограниченного времени (обычно от нескольких минут до нескольких часов, в зависимости от правил тарифа). Затем вам предоставляется возможность ввести личные данные пассажира (имя, фамилию, дату рождения, номер паспорта и т.д.). Крайне важно проверить эти данные на этом этапе, так как после оплаты исправление ошибок часто бывает платным или невозможным."
		},
		{
			id: 2,
			title: 'Что произойдет, когда я забронирую авиабилет?',
			content:
				"Во-первых, система бронирования авиакомпании или агентства проверяет наличие свободных мест на выбранном рейсе по указанному тарифу. Если места есть, система временно 'блокирует' одно из них для вас, чтобы его не смог купить кто-то другой в течение ограниченного времени (обычно от нескольких минут до нескольких часов, в зависимости от правил тарифа). Затем вам предоставляется возможность ввести личные данные пассажира (имя, фамилию, дату рождения, номер паспорта и т.д.). Крайне важно проверить эти данные на этом этапе, так как после оплаты исправление ошибок часто бывает платным или невозможным."
		}
	];
</script>

<main
	class="tablet:px-5 tablet:gap-[55px] desktop:gap-[80px] mx-auto flex flex-col gap-[45px] px-4"
>
	<!-- Преимущества -->
	<section>
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2>Авиабилеты в любую точку мира — быстро и без переплат</h2>
			<p>Умный сервис для покупки авиабилетов</p>
		</div>
		<div class="desktop:flex-row flex flex-col gap-2">
			{#each cardsData as card}
				{@render cardSnippet(
					card.title,
					card.description,
					card.icon,
					card.link.title,
					card.link.url
				)}
			{/each}
		</div>
	</section>
	<!-- Популярные направления -->
	<section class="flex flex-col">
		<h2 class="mb-[15px]">Популярные направления</h2>
		<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
			{#each popularDirections as popular}
				{@render directionTag(popular)}
			{/each}
		</div>
		<div class="bg-white p-4">Слайдер с направлениями</div>
	</section>
	<!-- Страны -->
	<section>
		<div class="mb-5 flex flex-col gap-[13px]">
			<h2 class="text-center">В какую страну хотели бы полететь?</h2>
			<p class="p3 text-center">Выберите страну и узнайте стоимость авиабилетов</p>
		</div>
		<div
			class="tablet:flex-row tablet:flex-wrap tablet:basis-2 desktop:basis-4 tablet:gap-4 mb-2.5 flex flex-col gap-2.5"
		>
			{#each countryCards as card}
				{@render countryCard(card.name, card.price, card.img)}
			{/each}
		</div>
		<a
			href="/"
			class="text-accent-blue border-accent-blue tablet:max-w-[356px] desktop:max-w-[288px] bg-gray-bg tablet:h-[150px] flex w-full items-center justify-center rounded-[13px] border py-[20px] sm:px-[14px]"
		>
			Все страны
		</a>
	</section>
	<!-- Авиакомпании -->
	<section class="rounded-[13px] bg-white py-5">
		<div class="mb-[15px] px-[21px]">
			<h2 class="mb-[13px]">Авиакомпании</h2>
			<p class="p3">
				Только авиакомпании, которые гарантируют безопасность и качественный сервис на борту
			</p>
		</div>
		<!-- airlines icons -->
		<ul class="[&_li]:not-last:border-b [&_li]:not-last:border-b-gray-bg mb-5">
			<li>
				{@render airlineItem('AЭ', 'Аэрофлот', 'SU')}
			</li>
			<li>
				{@render airlineItem('AЭ', 'Аэрофлот', 'SU')}
			</li>
			<li>
				{@render airlineItem('AЭ', 'Аэрофлот', 'SU')}
			</li>
			<li>
				{@render airlineItem('AЭ', 'Аэрофлот', 'SU')}
			</li>
			<li>
				{@render airlineItem('AЭ', 'Аэрофлот', 'SU')}
			</li>
		</ul>
		<div class="px-[21px]">
			<a
				href="/"
				class="text-accent-blue border-accent-blue tablet:max-w-[356px] desktop:max-w-[288px] tablet:h-[150px] flex h-[52px] w-full items-center justify-center rounded-[13px] border px-[18px]"
			>
				Все страны
			</a>
		</div>
	</section>
	<!-- ЧаВо -->
	<section class="bg-accent-blue overflow-hidden rounded-[13px]">
		<div class="rounded-[13px] bg-white px-5 pt-5">
			<h2 class="mb-[13px]">Часто задаваемые вопросы</h2>
			<ul class="[&_li]:not-last:border-b [&_li]:not-last:border-b-gray-bg">
				{#each qa as item}
					<li>
						{@render qaItem(item.id, item.title, item.content)}
					</li>
				{/each}
			</ul>
		</div>
		<div class="bg-accent-blue relative p-5 text-white">
			<h2 class="mb-[7px]">Остались вопросы?</h2>
			<p class="mb-5">Просто напишите нам в Telegram-чате. Постараемся помочь как можно быстрее!</p>
			<a
				href="#"
				class="flex h-[45px] items-center justify-center gap-3 rounded-lg bg-white px-8 py-2.5 text-black"
				><IconTelegram /> Перейти в Телеграм</a
			>
			<span class="absolute bottom-0 right-0 z-0"><IconBigSuites /></span>
		</div>
	</section>
	<section>
		<h2 class="mb-[15px]">Журнал путешествий</h2>
		<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
			{#each blogCategories as popular}
				{@render directionTag(popular)}
			{/each}
		</div>
		<div class="bg-white p-4">Слайдер с новостями блога</div>
	</section>
	<!-- SEO ARTICLE -->
	<section class="bg-white p-[15px]">
		<h3 class="mb-5">Купить авиабилеты онлайн — быстрый поиск по всем авиакомпаниям</h3>
		<div class="mb-[30px] flex items-center justify-center gap-[19px]">
			<div
				class="flex h-[44px] w-[47px] items-center justify-center rounded-[13px] bg-white shadow-xl"
			>
				<IconRocketUp />
			</div>
			<p>От надёжных партнёров и авиакомпаний</p>
		</div>
		<p class="mb-[15px]">
			Забронируйте авиабилеты дешево без скрытых комиссий. Наш сервис сравнивает цены от сотен
			авиакомпаний и агентств, помогая найти оптимальный вариант по маршруту, дате и бюджету.
			Мгновенное подтверждение бронирования и удобные фильтры делают планирование путешествия
			простым. Летайте чаще и выгодно с нашим умным поиском!
		</p>
		<a href="#" class="font-normal">Развернуть</a>
	</section>
</main>

{#snippet cardSnippet(
	title: string,
	description: string,
	Icon: any,
	linkTitle: string | null,
	linkUrl: string | null
)}
	<div
		class="tablet:px-[30px] tablet:py-[25px] tablet:h-[198px] desktop:h-[220px] group relative h-[179px] overflow-hidden rounded-[13px] bg-white px-[20px] py-[15px]"
	>
		<h5 class="group-hover:text-accent-blue mb-2 transition-colors">{title}</h5>
		<p class="p3 mb-[19px] text-gray-600">{description}</p>
		{#if linkUrl}
			<a href={linkUrl} class="flex gap-1">{linkTitle}</a>
		{/if}
		<div class="absolute bottom-0 right-0">
			<Icon />
		</div>
	</div>
{/snippet}

{#snippet directionTag(value: string, state: 'active' | 'default' = 'default')}
	<button
		type="button"
		class="px-4.5 h-10 text-nowrap rounded-[13px] bg-white text-sm {state === 'active'
			? 'bg-blue-stroke text-accent-blue'
			: ''}"
	>
		{value}
	</button>
{/snippet}

{#snippet countryCard(name: string, price: string, img: string)}
	<div
		class="{`bg-[url(${img})]`} tablet:max-w-[356px] desktop:max-w-[288px] flex h-[150px] w-full flex-col items-start justify-end rounded-[13px] bg-white bg-cover bg-center px-[14px] py-[10px] text-white"
	>
		<h4>{name}</h4>
		<p class="p2-semibold">от {price}₽</p>
	</div>
{/snippet}

{#snippet airlineItem(logo: string, name: string, code: string)}
	<div class="flex items-center gap-2 px-[21px] py-[17px]">
		<div class="bg-accent-blue h-10 w-10 shrink-0 items-center justify-center rounded-full">
			<span>АЭ</span>
		</div>
		<div class="flex w-full items-center justify-between">
			<div class="flex flex-col">
				<span class="font-medium">Аэрофлот</span>
				<span class="text-gray-500">SU</span>
			</div>
			<IconArrowRight />
		</div>
	</div>
{/snippet}

{#snippet qaItem(id: string | number, title: string, content: string)}
	<div class="flex flex-col gap-2.5 py-5">
		<button
			type="button"
			class={`${visibleQuestion === id ? 'text-accent-blue' : ''} p2 flex items-center justify-between text-start font-semibold transition-colors`}
			onclick={() => {
				if (visibleQuestion === id) {
					visibleQuestion = null;
				} else {
					visibleQuestion = id;
				}
			}}
			><span class="w-4/5">{title}</span>
			<span class="flex h-10 w-10 items-center justify-center"
				><IconArrowBottom
					class={`${visibleQuestion === id ? 'rotate-180' : ''} transition-all`}
				/></span
			>
		</button>
		{#if visibleQuestion === id}
			{$inspect(visibleQuestion)}
			<p transition:slide={{ delay: 0, axis: 'y', duration: 300, easing: quintOut }}>
				{content}
			</p>
		{/if}
	</div>
{/snippet}
