// ----- SEO DATA -----
export const seoDataAirports = {
	title: 'Аэропорты — ворота в мир, где начинаются путешествия',
	content:
		'Аэропорты — это место, где начинаются и заканчиваются наши приключения. Сюда мы приезжаем в предвкушении новых маршрутов и возвращаемся с яркими воспоминаниями. Сегодня это не просто пересадочные узлы, а лицо городов и стран — именно здесь складывается первое впечатление о месте. От крупнейших европейских хабов до самых отдалённых взлётных полос, включая даже Антарктиду, — аэропорты соединяют мир. Куда бы вы ни летели, ваш путь всегда начинается с них.',
	imgUrl: '/seo-placeholder.png',
	imgAlt: 'Image Seo Alt Text'
};

export const seoDataAirportSherem = {
	title: ({ airport, iataCode, country }: { airport: string; iataCode: string; country: string }) =>
		`Аэропорт ${airport} (${iataCode}), ${country}`,
	content:
		'Аэропорт Шереметьево — один из крупнейших и самых загруженных аэропортов России, обеспечивающий как внутренние, так и международные перелёты. Он расположен всего в 29 км к северо-западу от центра Москвы и соединяет столицу с более чем 200 направлениями по всему миру. Шереметьево имеет несколько современных терминалов с удобной инфраструктурой: магазины, рестораны, лаунж-зоны и бизнес-залы. Аэропорт обслуживает более 36 авиакомпаний, среди которых',
	imgUrl: '/seo-airport.png',
	imgAlt: ({ airport }: { airport: string }) => `Аэропорт ${airport}`
};

export const seoDataFlights = {
	title: 'Купить авиабилеты онлайн — быстрый поиск по всем авиакомпаниям',
	subTitle: 'От надёжных партнёров и авиакомпаний',
	content:
		'Забронируйте авиабилеты дешево без скрытых комиссий. Наш сервис сравнивает цены от сотен авиакомпаний и агентств, помогая найти оптимальный вариант по маршруту, дате и бюджету. Мгновенное подтверждение бронирования и удобные фильтры делают планирование путешествия простым. Летайте чаще и выгодно с нашим умным поиском!'
};

// ----- QA PLACEHOLDER DATA -----
export const qa = [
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

// ----- POPULAR DIRECTIONS -----
export const popularDirections = [
	'Любые',
	'На море',
	'В горы',
	'Без визы',
	'По Европе',
	'По России',
	'По Азии',
	'С детьми'
];

// ----- FLIGHTS PAGE BLOG CATEGORIES -----
export const blogCategories = [
	'Советы путешественникам',
	'Визы',
	'Куда поехать',
	'Про города',
	'Новости',
	'Правила въезда',
	'Нормы багажа'
];

// ----- FLIGHTS PAGE COUNTRY CARDS -----
export const countryCards = [
	{ name: 'Польша', price: '9 475', img: '/country-placeholder.png' },
	{ name: 'Таиланд', price: '9 475', img: '/country-placeholder.png' },
	{ name: 'Китай', price: '9 475', img: '/country-placeholder.png' },
	{ name: 'Беларусь', price: '9 475', img: '/country-placeholder.png' },
	{ name: 'Все страны', price: '9 475', img: '/country-placeholder.png' },
	{ name: 'Сингапур', price: '9 475', img: '/country-placeholder.png' },
	{ name: 'Бразилия', price: '9 475', img: '/country-placeholder.png' }
];

// ----- FLIGHTS PAGE INFO CARDS -----
import IconAirplaneBig from '$lib/components/icons/IconAirplaneBig.svelte';
import IconBreifcaseBig from '$lib/components/icons/IconBreifcaseBig.svelte';
import IconStarWithMark from '$lib/components/icons/IconStarWithMark.svelte';
export const cardsData = [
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

// ----- MAIN MENU -----

export const mainMenuData = [
	{
		title: 'Полезное',
		url: '/flights',
		image: { url: '/menu-usefull.png', alt: 'Полезное' },
		items: [
			{ name: 'О сервисе', url: '/about' },
			{ name: 'Реклама', url: '/advertising' },
			{ name: 'Журнал', url: '/blog' },
			{ name: 'Способы оплаты', url: '/payment-methods' },
			{ name: 'Вакансии', url: '/careers' },
			{ name: 'Наши парнёры', url: '/partners' },
			{ name: 'Контакты', url: '/contacts' }
		]
	},
	{
		title: 'Авиабилеты',
		url: '/flights',
		image: { url: '/menu-flights.png', alt: 'Авиабилеты' },
		items: [
			{ name: 'Авиакомпании', url: '/airlines' },
			{ name: 'Страны', url: '/countries' },
			{ name: 'Города', url: '/cities' },
			{ name: 'Аэропорты', url: '/airports' },
			{ name: 'Маршруты', url: '/flights/routes' }
		]
	},
	{
		title: 'Отели',
		url: '/hotels',
		image: { url: '/menu-hotels.png', alt: 'Отели' },
		items: [
			{ name: 'Отели по странам', url: '/hotels/countries' },
			{ name: 'Отели по городам', url: '/hotels/cities' }
		]
	},
	{
		title: 'Автобусы',
		url: '/buses',
		image: { url: '/menu-bus.png', alt: 'Автобусы' },
		items: [{ name: 'Маршруты', url: '/buses/routes' }]
	},
	{
		title: 'Ж/Д билеты',
		url: '/trains',
		image: { url: '/menu-railways.png', alt: 'Ж/Д билеты' },
		items: [
			{ name: 'Поезда', url: '/trains/list' },
			{ name: 'Маршруты', url: '/trains/routes' },
			{ name: 'Вокзалы', url: '/trains/stations' }
		]
	},
	{
		title: 'Как добраться?',
		url: '/routes',
		image: { url: '/menu-routes.png', alt: 'Как добраться?' },
		items: [{ name: 'Маршруты', url: '/routes' }]
	}
];

// ----- HOTELS PAGE: SERVICE CARDS (О сервисе) -----
import IconHotelBig from '$lib/components/icons/IconHotelBig.svelte';
import IconPhoneBig from '$lib/components/icons/IconPhoneBig.svelte';
export const hotelServiceCards = [
	{
		title: 'Проверенные отели от партнёров',
		description: 'Широкий выбор от эконом до люкса по России и за рубежом',
		icon: IconHotelBig,
		link: { title: null, url: null }
	},
	{
		title: 'Всё прозрачно — никаких неожиданностей',
		description: 'Условия бронирования: питание, отмена, важные правила — чётко указаны на странице отеля',
		icon: IconBreifcaseBig,
		link: { title: null, url: null }
	},
	{
		title: 'Честные цены без переплат',
		description: 'Планируйте проживание легко — финальная стоимость известна сразу, без скрытых комиссий',
		icon: IconStarWithMark,
		link: { title: null, url: null }
	},
	{
		title: 'Поддержка 24/7',
		description: 'Ваш персональный менеджер доступен круглосуточно. Мы помогаем вам на всех этапах отдыха: спланируем идеальный тур и будем на связи.',
		icon: IconPhoneBig,
		link: { title: null, url: null }
	}
];

// ----- HOTELS PAGE: DESTINATION CARDS -----
export const hotelDestinationCards = [
	{ id: 'moscow', name: 'Москва', img: '/country-placeholder.png', href: '/hotels/search?destination=moscow' },
	{ id: 'spb', name: 'Санкт-Петербург', img: '/country-placeholder.png', href: '/hotels/search?destination=spb' },
	{ id: 'kaliningrad', name: 'Калининград', img: '/country-placeholder.png', href: '/hotels/search?destination=kaliningrad' },
	{ id: 'kazan', name: 'Казань', img: '/country-placeholder.png', href: '/hotels/search?destination=kazan' },
	{ id: 'sochi', name: 'Сочи', img: '/country-placeholder.png', href: '/hotels/search?destination=sochi' },
	{ id: 'karelia', name: 'Карелия', img: '/country-placeholder.png', href: '/hotels/search?destination=karelia' },
	{ id: 'altai', name: 'Алтай', img: '/country-placeholder.png', href: '/hotels/search?destination=altai' }
];

// ----- HOTELS PAGE: BOOKING STEPS -----
export const hotelBookingSteps = [
	{
		id: '01',
		title: 'Поиск отеля',
		description:
			'Укажите город, даты заезда и выезда и количество гостей, чтобы увидеть доступные варианты',
		link: { title: 'Выбрать отель', url: '/hotels/search' }
	},
	{
		id: '02',
		title: 'Выбор варианта',
		description: 'Сравните отели по цене, расположению и отзывам и выберите подходящий вариант',
		link: null
	},
	{
		id: '03',
		title: 'Бронирование и оплата',
		description: 'Заполните данные гостей и оплатите бронирование — безопасно и без скрытых комиссий',
		link: null
	},
	{
		id: '04',
		title: 'Подтверждение',
		description:
			'Получите подтверждение бронирования на почту и отправляйтесь в путешествие!',
		link: null
	}
];

// ----- HOTELS PAGE: COUNTRIES WITH CITIES -----
export const hotelCountryGroups = [
	{
		id: 'turkey',
		name: 'Турция',
		img: '/country-placeholder.png',
		href: '/hotels/search?country=turkey',
		cities: [
			{ name: 'Стамбул', href: '/hotels/search?destination=istanbul' },
			{ name: 'Сиде', href: '/hotels/search?destination=side' },
			{ name: 'Анталия', href: '/hotels/search?destination=antalya' },
			{ name: 'Бодрум', href: '/hotels/search?destination=bodrum' },
			{ name: 'Мармарис', href: '/hotels/search?destination=marmaris' }
		]
	},
	{
		id: 'georgia',
		name: 'Грузия',
		img: '/country-placeholder.png',
		href: '/hotels/search?country=georgia',
		cities: [
			{ name: 'Тбилиси', href: '/hotels/search?destination=tbilisi' },
			{ name: 'Батуми', href: '/hotels/search?destination=batumi' },
			{ name: 'Кутаиси', href: '/hotels/search?destination=kutaisi' },
			{ name: 'Сигнаги', href: '/hotels/search?destination=signagi' },
			{ name: 'Боржоми', href: '/hotels/search?destination=borjomi' }
		]
	},
	{
		id: 'uae',
		name: 'ОАЭ',
		img: '/country-placeholder.png',
		href: '/hotels/search?country=uae',
		cities: [
			{ name: 'Дубай', href: '/hotels/search?destination=dubai' },
			{ name: 'Абу-Даби', href: '/hotels/search?destination=abudhabi' },
			{ name: 'Шарджа', href: '/hotels/search?destination=sharjah' },
			{ name: 'Рас-эль-Хайма', href: '/hotels/search?destination=rak' },
			{ name: 'Фуджейра', href: '/hotels/search?destination=fujairah' }
		]
	},
	{
		id: 'russia',
		name: 'Россия',
		img: '/country-placeholder.png',
		href: '/hotels/search?country=russia',
		cities: [
			{ name: 'Москва', href: '/hotels/search?destination=moscow' },
			{ name: 'Сочи', href: '/hotels/search?destination=sochi' },
			{ name: 'Санкт-Петербург', href: '/hotels/search?destination=spb' },
			{ name: 'Казань', href: '/hotels/search?destination=kazan' },
			{ name: 'Карелия', href: '/hotels/search?destination=karelia' }
		]
	},
	{
		id: 'thailand',
		name: 'Таиланд',
		img: '/country-placeholder.png',
		href: '/hotels/search?country=thailand',
		cities: [
			{ name: 'Бангкок', href: '/hotels/search?destination=bangkok' },
			{ name: 'Пхукет', href: '/hotels/search?destination=phuket' },
			{ name: 'Паттайя', href: '/hotels/search?destination=pattaya' },
			{ name: 'Самуи', href: '/hotels/search?destination=samui' },
			{ name: 'Краби', href: '/hotels/search?destination=krabi' }
		]
	},
	{
		id: 'egypt',
		name: 'Египет',
		img: '/country-placeholder.png',
		href: '/hotels/search?country=egypt',
		cities: [
			{ name: 'Хургада', href: '/hotels/search?destination=hurghada' },
			{ name: 'Шарм-эль-Шейх', href: '/hotels/search?destination=sharm' },
			{ name: 'Каир', href: '/hotels/search?destination=cairo' },
			{ name: 'Луксор', href: '/hotels/search?destination=luxor' },
			{ name: 'Дахаб', href: '/hotels/search?destination=dahab' }
		]
	}
];

// ----- HOTELS PAGE: BLOG CATEGORIES -----
export const hotelBlogCategories = ['Отели', 'Визы', 'Куда поехать', 'Новости', 'Советы'];

// ----- HOTELS PAGE: BLOG ARTICLES -----
export const hotelBlogArticles = [
	{
		id: 1,
		title: 'Лучшие бюджетные отели Стамбула в 2024 году',
		category: 'Отели',
		img: '/seo-placeholder.png',
		href: '/blog/istanbul-budget-hotels'
	},
	{
		id: 2,
		title: 'Как выбрать отель у моря: советы опытных путешественников',
		category: 'Советы',
		img: '/seo-placeholder.png',
		href: '/blog/beach-hotel-tips'
	},
	{
		id: 3,
		title: 'ОАЭ без визы: что нужно знать перед поездкой',
		category: 'Визы',
		img: '/seo-placeholder.png',
		href: '/blog/uae-visa-free'
	},
	{
		id: 4,
		title: 'Куда поехать этой осенью: 5 неожиданных направлений',
		category: 'Куда поехать',
		img: '/seo-placeholder.png',
		href: '/blog/autumn-destinations'
	}
];

// ----- HOTELS PAGE: POPULAR HOTELS BY CITY -----
export const hotelPopularCities = [
	'Москва',
	'Санкт-Петербург',
	'Казань',
	'Екатеринбург',
	'Тула',
	'Архангельск',
	'Сочи'
];

export interface HotelCardData {
	id: string;
	name: string;
	href: string;
	location: string;
	stars: number;
	rating: number;
	ratingLabel: string;
	reviews?: string;
	amenities: string[];
	price: number;
	images: string[];
}

const ALL_AMENITIES = ['Wi-Fi', 'ТВ', 'Парковка', 'Бассейн', 'Ресторан', 'Спа', 'Фитнес'];

function makeHotels(city: string, country: string): HotelCardData[] {
	return [
		{
			id: `${city}-1`,
			name: 'Grand Hotel & Spa',
			href: '/hotels/grand-hotel-spa',
			location: `${city}, ${country}`,
			stars: 5,
			rating: 8.7,
			ratingLabel: 'Очень хорошо',
			reviews: '1,1k отзывов',
			amenities: ALL_AMENITIES,
			price: 6500,
			images: ['/country-placeholder.png']
		},
		{
			id: `${city}-2`,
			name: 'City Center Inn',
			href: '/hotels/city-center-inn',
			location: `${city}, ${country}`,
			stars: 4,
			rating: 7.9,
			ratingLabel: 'Хорошо',
			reviews: '843 отзыва',
			amenities: ['Wi-Fi', 'ТВ', 'Парковка', 'Ресторан'],
			price: 4000,
			images: ['/country-placeholder.png']
		},
		{
			id: `${city}-3`,
			name: 'Boutique Hotel Luxe',
			href: '/hotels/boutique-hotel-luxe',
			location: `${city}, ${country}`,
			stars: 4,
			rating: 8.5,
			ratingLabel: 'Превосходно',
			reviews: '2,3k отзывов',
			amenities: ['Wi-Fi', 'ТВ', 'Бассейн', 'Спа'],
			price: 3200,
			images: ['/country-placeholder.png']
		},
		{
			id: `${city}-4`,
			name: 'Apart Hotel Comfort',
			href: '/hotels/apart-hotel-comfort',
			location: `${city}, ${country}`,
			stars: 3,
			rating: 8.2,
			ratingLabel: 'Отлично',
			reviews: '512 отзывов',
			amenities: ['Wi-Fi', 'ТВ', 'Парковка'],
			price: 2800,
			images: ['/country-placeholder.png']
		},
		{
			id: `${city}-5`,
			name: 'Premier Hotel',
			href: '/hotels/premier-hotel',
			location: `${city}, ${country}`,
			stars: 5,
			rating: 9.1,
			ratingLabel: 'Превосходно',
			reviews: '4,7k отзывов',
			amenities: ALL_AMENITIES,
			price: 8900,
			images: ['/country-placeholder.png']
		}
	];
}

export const hotelPopularByCity: Record<string, HotelCardData[]> = {
	'Москва': makeHotels('Москва', 'Россия'),
	'Санкт-Петербург': makeHotels('Санкт-Петербург', 'Россия'),
	'Казань': makeHotels('Казань', 'Россия'),
	'Екатеринбург': makeHotels('Екатеринбург', 'Россия'),
	'Тула': makeHotels('Тула', 'Россия'),
	'Архангельск': makeHotels('Архангельск', 'Россия'),
	'Сочи': makeHotels('Сочи', 'Россия')
};

// ANCHORS

export const anchorsButtons = {
	airlines: [
		{ name: 'Билеты на самолёт', url: 'flight-tickets' },
		{ name: 'Направления', url: 'directions' },
		{ name: 'Факты', url: 'facts' },
		{ name: 'Города', url: 'cities' },
		{ name: 'Страны', url: 'countries' },
		{ name: 'Аэропорты', url: 'airports' },
		{ name: 'Багаж', url: 'baggage' },
		{ name: 'Контакты', url: 'contacts' }
	],
	airports: [
		{ name: 'Онлайн табло', url: 'online-board' },
		{ name: 'Билеты на самолёт', url: 'flight-tickets' },
		{ name: 'Факты', url: 'facts' },
		{ name: 'Авиакомпании', url: 'airlines' },
		{ name: 'Прямые рейсы', url: 'direct-flights' }
	],
	cities: [
		{ name: 'Календарь цен', url: 'price-calendar' },
		{ name: 'Билеты на самолёт', url: 'flight-tickets' },
		{ name: 'Расписание рейсов', url: 'flight-schedule' },
		{ name: 'Факты', url: 'facts' },
		{ name: 'Авиакомпании', url: 'airlines' },
		{ name: 'Аэропорты', url: 'airports' }
	],
	countries: [
		{ name: 'Календарь цен', url: 'price-calendar' },
		{ name: 'Билеты на самолёт', url: 'flight-tickets' },
		{ name: 'Расписание рейсов', url: 'flight-schedule' },
		{ name: 'Факты', url: 'facts' },
		{ name: 'Авиакомпании', url: 'airlines' },
		{ name: 'Аэропорты', url: 'airports' }
	],
	routes: [
		{ name: 'Календарь цен', url: 'price-calendar' },
		{ name: 'Билеты на самолёт', url: 'flight-tickets' },
		{ name: 'Расписание рейсов', url: 'flight-schedule' },
		{ name: 'Факты', url: 'facts' },
		{ name: 'Авиакомпании', url: 'airlines' },
		{ name: 'Аэропорты', url: 'airports' }
	]
};
