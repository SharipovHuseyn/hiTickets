<script lang="ts">
	import IconAirplaneBig from '$lib/components/icons/IconAirplaneBig.svelte';
	import IconBreifcaseBig from '$lib/components/icons/IconBreifcaseBig.svelte';
	import IconStarWithMark from '$lib/components/icons/IconStarWithMark.svelte';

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
</script>

<main
	class="tablet:px-5 tablet:gap-[55px] desktop:gap-[80px] mx-auto flex flex-col gap-[45px] px-4"
>
	<!-- Преимущества -->
	<section>
		<div class="mb-[25px] flex flex-col gap-[13px]">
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
	<section class="flex flex-col gap-5">
		<h2 class="mb-[15px]">Популярные направления</h2>
		<div class="flex gap-[11px]">
			{#each popularDirections as popular}
				{@render directionTag(popular)}
			{/each}
		</div>
		<div class="bg-white p-4">Слайдер с направлениями</div>
	</section>
	<!-- Страны -->
	<section>
		<h2 class="mb-[13px]">В какую страну хотели бы полететь?</h2>
		<p class="p3 mb-[30px]">Выберите страну и узнайте стоимость авиабилетов</p>
		<div
			class="tablet:flex-row tablet:flex-wrap tablet:basis-2 desktop:basis-4 tablet:gap-4 flex flex-col gap-2.5"
		>
			{#each countryCards as card}
				{@render countryCard(card.name, card.price, card.img)}
			{/each}
			<a
				href="/"
				class="text-accent-blue border-accent-blue tablet:max-w-[356px] desktop:max-w-[288px] bg-gray-bg flex h-[150px] w-full items-center justify-center rounded-[13px] border px-[14px] py-[10px]"
			>
				Все страны
			</a>
		</div>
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
		class="px-4.5 h-10 rounded-[13px] bg-white text-sm {state === 'active'
			? 'bg-blue-stroke text-accent-blue'
			: ''}"
	>
		{value}
	</button>
{/snippet}

{#snippet countryCard(name: string, price: string, img: string)}
	<div
		class="{`bg-[url(${img})]`} bg-center bg-cover text-white tablet:max-w-[356px] desktop:max-w-[288px] flex h-[150px] w-full flex-col items-start justify-end rounded-[13px] bg-white px-[14px] py-[10px]"
	>
		<h4>{name}</h4>
		<p class="p2-semibold">от {price}₽</p>
	</div>
{/snippet}
