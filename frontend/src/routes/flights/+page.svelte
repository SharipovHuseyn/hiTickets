<script lang="ts">
	import IconAirplaneBig from '$lib/components/icons/IconAirplaneBig.svelte';
	import IconBreifcaseBig from '$lib/components/icons/IconBreifcaseBig.svelte';
	import IconStarWithMark from '$lib/components/icons/IconStarWithMark.svelte';
	import IconArrowRight from '$lib/components/icons/IconArrowRight.svelte';
	import { slide } from 'svelte/transition';
	import { quintOut } from 'svelte/easing';
	import IconArrowBottom from '$lib/components/icons/IconArrowBottom.svelte';
	import IconTelegram from '$lib/components/icons/IconTelegram.svelte';
	import IconBigSuitesMobile from '$lib/components/icons/BigSuites/mobile.svelte';
	import IconBigSuitesTablet from '$lib/components/icons/BigSuites/tablet.svelte';
	import IconBigSuitesDesktop from '$lib/components/icons/BigSuites/desktop.svelte';

	import Airlines from '$lib/components/Airlines.svelte';
	import CountriesButton from '$lib/components/AllCountriesButton.svelte';
	import FilterCategoryButton from '$lib/components/FilterCategoryButton.svelte';
	import CountryCard from '$lib/components/CountryCard.svelte';
	import BenefitsCard from '$lib/components/BenefitsCard.svelte';
	import SectionRoot from '$lib/components/SectionRoot.svelte';
	import InfoBlockSEO from '$lib/components/MainPageSeoBlock.svelte';
	import FlightsNavigationBlock from '$lib/components/FlightsNavigationBlock.svelte';
	import Breadcrumbs from '$lib/components/Breadcrumbs.svelte';

	let visibleQuestion = $state<string | number | null>(null);
	let popularRoutesFilter = $state<string | null>(null);
	let blogArticlesFilter = $state<string | null>(null);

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
		{ name: 'Бразилия', price: '9 475', img: '/country-placeholder.png' }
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

	const seoBlock = {
		title: 'Купить авиабилеты онлайн — быстрый поиск по всем авиакомпаниям',
		subTitle: 'От надёжных партнёров и авиакомпаний',
		content:
			'Забронируйте авиабилеты дешево без скрытых комиссий. Наш сервис сравнивает цены от сотен авиакомпаний и агентств, помогая найти оптимальный вариант по маршруту, дате и бюджету. Мгновенное подтверждение бронирования и удобные фильтры делают планирование путешествия простым. Летайте чаще и выгодно с нашим умным поиском!'
	};
</script>

<!-- gap-[80px] -->
<main
	class="tablet:px-5 tablet:space-y-13.75 desktop:px-0 desktop:pt-20 mx-auto flex flex-col space-y-20 px-4 pt-12"
>
	<!-- Преимущества -->
	<SectionRoot aria-labelledby="title-benefits">
		<div class="mb-[25px] flex flex-col gap-[13px] text-center">
			<h2 id="title-benefits">Авиабилеты в любую точку мира — быстро и без переплат</h2>
			<p>Умный сервис для покупки авиабилетов</p>
		</div>
		<div class="desktop:flex-row flex flex-col gap-2">
			{#each cardsData as card}
				<BenefitsCard
					title={card.title}
					description={card.description}
					SvgIcon={card.icon}
					link={{ url: card.link.url, title: card.link.title }}
				/>
			{/each}
		</div>
	</SectionRoot>

	<!-- Популярные направления -->
	<SectionRoot className="flex flex-col" aria-labelledby="title-popular-routes">
		<h2 class="mb-[15px]" id="title-popular-routes">Популярные направления</h2>
		<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
			{#each popularDirections as popular}
				<FilterCategoryButton
					onclick={() => (popularRoutesFilter = popular)}
					selected={popularRoutesFilter === popular}>{popular}</FilterCategoryButton
				>
			{/each}
		</div>
		<div class="bg-section-bg transition-default p-4">Слайдер с направлениями</div>
	</SectionRoot>

	<!-- Страны -->
	<SectionRoot aria-labelledby="title-where-togo">
		<div class="mb-5 flex flex-col gap-[13px]">
			<h2 class="text-center" id="title-where-togo">В какую страну хотели бы полететь?</h2>
			<p class="p3 text-center">Выберите страну и узнайте стоимость авиабилетов</p>
		</div>
		<div
			class=" tablet:gap-4 tablet:grid-cols-2 desktop:grid-cols-4 mb-2.5 grid grid-cols-1 gap-2.5"
		>
			{#each countryCards as card}
				<CountryCard href="/" country={card.name} imgSrc={card.img} price={card.price} />
			{/each}
			<CountriesButton class="grow" />
		</div>
	</SectionRoot>

	<!-- Авиакомпании -->
	<SectionRoot aria-labelledby="title-airlines">
		<Airlines
			onShowAll={() => {
				console.log('Show all airlines clicked');
				// Можно добавить навигацию к полному списку авиакомпаний
			}}
		/>
	</SectionRoot>

	<!-- ЧаВо -->
	<SectionRoot
		className="bg-accent-blue rounded-default overflow-hidden"
		aria-labelledby="title-faq"
	>
		<div
			class=" rounded-b-default tablet:px-7.5 tablet:pt-7.5 desktop:px-8.75 desktop:pt-8.75 bg-section-bg transition-default px-5 pt-5"
		>
			<h2 class="mb-[13px]" id="title-faq">Часто задаваемые вопросы</h2>
			<ul class="[&_li]:not-last:border-b [&_li]:not-last:border-b-gray-bg">
				{#each qa as item}
					<li>
						{@render qaItem(item.id, item.title, item.content)}
					</li>
				{/each}
			</ul>
		</div>
		<div
			class="bg-accent-blue rounded-b-default tablet:pb-7.5 desktop:pb-10.5 desktop:px-11.25 desktop:py-10.5 desktop:justify-between relative flex flex-col p-5 pb-6 text-white"
		>
			<div class="desktop:w-1/3 tablet:w-1/2 w-full">
				<h2 class="tablet:mb-4 desktop:text-[37px] tablet:text-[28px] mb-[7px]">
					Остались вопросы?
				</h2>
				<p class="tablet:mb-6.25 mb-5">
					Просто напишите нам в Telegram-чате. Постараемся помочь как можно быстрее!
				</p>
			</div>
			<a
				href="/"
				class="h-11.25 tablet:h-12.5 tablet:w-fit flex w-full items-center justify-center gap-3 self-end rounded-lg bg-white px-8 py-2.5 text-black"
				><IconTelegram /> Перейти в Телеграм</a
			>
			<!-- background image -->
			<span class="desktop:right-1/2 tablet:hidden absolute bottom-0 right-0 z-0">
				<IconBigSuitesMobile />
			</span>
			<span
				class="desktop:right-1/2 tablet:block desktop:hidden absolute bottom-0 right-0 z-0 hidden"
			>
				<IconBigSuitesTablet />
			</span>
			<span
				class="tablet:hidden desktop:block absolute inset-0 bottom-0 left-1/2 top-1/4 z-0 hidden -translate-x-1/2 -translate-y-1/2"
			>
				<IconBigSuitesDesktop />
			</span>
		</div>
	</SectionRoot>

	<SectionRoot aria-labelledby="title-blog" class="">
		<h2 class="mb-[15px]" id="title-blog">Журнал путешествий</h2>
		<div class="mb-5 flex w-full gap-[11px] overflow-x-auto">
			{#each blogCategories as popular}
				<FilterCategoryButton
					onclick={() => (blogArticlesFilter = popular)}
					selected={blogArticlesFilter === popular}>{popular}</FilterCategoryButton
				>
			{/each}
		</div>
		<div class="bg-section-bg p-4">Слайдер с новостями блога</div>
	</SectionRoot>
	<!-- SEO ARTICLE -->
	<SectionRoot aria-labelledby="title-block-seo">
		<InfoBlockSEO title={seoBlock.title} content={seoBlock.content} subTitle={seoBlock.subTitle}/>
	</SectionRoot>
	<SectionRoot aria-labelledby="title-flights-nav-block">
		<FlightsNavigationBlock />
	</SectionRoot>
	<SectionRoot className="mb-6.75">
		<Breadcrumbs
			items={[
				{ label: 'Главная', href: '/', current: false },
				{ label: 'Авиабилеты', href: '/', current: true }
			]}
		/>
	</SectionRoot>
</main>

{#snippet qaItem(id: string | number, title: string, content: string)}
	<div class="flex flex-col gap-2.5 py-5">
		<button
			type="button"
			class={`${visibleQuestion === id ? 'text-accent-blue' : ''} text-base desktop:text-lg flex items-center justify-between text-start font-semibold transition-colors`}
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
			<p transition:slide={{ delay: 0, axis: 'y', duration: 300, easing: quintOut }}>
				{content}
			</p>
		{/if}
	</div>
{/snippet}
