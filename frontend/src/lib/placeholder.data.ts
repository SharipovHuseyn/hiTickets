import type { ResolvedAmenity } from '$lib/types/hotels';
import type { AppHref } from '$lib/types/navigation';
import { getHotelDestinationImage } from '$lib/utils/hotel-destination-image';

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

export interface MenuBlock {
	title: string;
	url: string;
	image: { url: string; alt: string };
	items: { name: string; url: string }[];
}

export const mainMenuData: MenuBlock[] = [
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
		description:
			'Условия бронирования: питание, отмена, важные правила — чётко указаны на странице отеля',
		icon: IconBreifcaseBig,
		link: { title: null, url: null }
	},
	{
		title: 'Честные цены без переплат',
		description:
			'Планируйте проживание легко — финальная стоимость известна сразу, без скрытых комиссий',
		icon: IconStarWithMark,
		link: { title: null, url: null }
	},
	{
		title: 'Поддержка 24/7',
		description:
			'Ваш персональный менеджер доступен круглосуточно. Мы помогаем вам на всех этапах отдыха: спланируем идеальный тур и будем на связи.',
		icon: IconPhoneBig,
		link: { title: null, url: null }
	}
];

// ----- HOTELS PAGE: DESTINATION CARDS -----
export const hotelDestinationCards = [
	{
		id: 'moscow',
		name: 'Москва',
		img: getHotelDestinationImage('Москва'),
		href: '/hotels/search?destination=moscow'
	},
	{
		id: 'spb',
		name: 'Санкт-Петербург',
		img: getHotelDestinationImage('Санкт-Петербург'),
		href: '/hotels/search?destination=spb'
	},
	{
		id: 'kaliningrad',
		name: 'Калининград',
		img: getHotelDestinationImage('Калининград'),
		href: '/hotels/search?destination=kaliningrad'
	},
	{
		id: 'kazan',
		name: 'Казань',
		img: getHotelDestinationImage('Казань'),
		href: '/hotels/search?destination=kazan'
	},
	{
		id: 'sochi',
		name: 'Сочи',
		img: getHotelDestinationImage('Сочи'),
		href: '/hotels/search?destination=sochi'
	},
	{
		id: 'karelia',
		name: 'Карелия',
		img: getHotelDestinationImage('Карелия'),
		href: '/hotels/search?destination=karelia'
	},
	{
		id: 'altai',
		name: 'Алтай',
		img: getHotelDestinationImage('Алтай'),
		href: '/hotels/search?destination=altai'
	}
];

// ----- HOTELS PAGE: BOOKING STEPS -----
type HotelBookingStep = {
	id: string;
	title: string;
	description: string;
	link: { title: string; url: '/hotels/search' } | null;
};

export const hotelBookingSteps: HotelBookingStep[] = [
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
		description:
			'Заполните данные гостей и оплатите бронирование — безопасно и без скрытых комиссий',
		link: null
	},
	{
		id: '04',
		title: 'Подтверждение',
		description: 'Получите подтверждение бронирования на почту и отправляйтесь в путешествие!',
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
export const hotelBlogCategories = [
	'Отели',
	'Визы',
	'Куда поехать',
	'Про города',
	'Новости',
	'Правила въезда',
	'Нормы багажа'
];

// ----- HOTELS PAGE: BLOG ARTICLES -----
export const hotelBlogArticles = [
	{
		id: 1,
		title: 'Что туристам нельзя делать в Турции',
		category: 'Отели',
		date: '11.01.2025',
		views: 23,
		comments: 15,
		img: '/seo-placeholder.png',
		href: '/blog/turkey-tourist-rules'
	},
	{
		id: 2,
		title: 'Как забронировать отель дешевле: скрытые фишки',
		category: 'Отели',
		date: '09.01.2025',
		views: 20,
		comments: 5,
		img: '/seo-placeholder.png',
		href: '/blog/hotel-booking-tips'
	},
	{
		id: 3,
		title: 'Как путешествовать с ручной кладью и не платить за багаж',
		category: 'Отели',
		date: '08.01.2025',
		views: 44,
		comments: 12,
		img: '/seo-placeholder.png',
		href: '/blog/hand-luggage-tips'
	},
	{
		id: 4,
		title: 'Как найти недорогие, но вкусные кафе в незнакомом городе',
		category: 'Отели',
		date: '04.01.2025',
		views: 45,
		comments: 10,
		img: '/seo-placeholder.png',
		href: '/blog/local-cafes-guide'
	},
	{
		id: 5,
		title: 'ОАЭ без визы: что нужно знать перед поездкой',
		category: 'Визы',
		date: '15.01.2025',
		views: 31,
		comments: 8,
		img: '/seo-placeholder.png',
		href: '/blog/uae-visa-free'
	},
	{
		id: 6,
		title: 'Куда поехать этой весной: 5 неожиданных направлений',
		category: 'Куда поехать',
		date: '12.01.2025',
		views: 57,
		comments: 19,
		img: '/seo-placeholder.png',
		href: '/blog/spring-destinations'
	}
];

// ----- HOTELS PAGE: FAQ -----
export const hotelFaq = [
	{
		id: 1,
		title: 'Как забронировать отель через HiTickets?',
		content:
			'Выберите направление и даты, укажите количество гостей и нажмите «Найти». В результатах поиска выберите подходящий отель и нажмите «Забронировать». Заполните данные гостей, выберите способ оплаты и подтвердите бронирование. Подтверждение придёт на вашу электронную почту.'
	},
	{
		id: 2,
		title: 'Можно ли отменить или изменить бронирование?',
		content:
			'Возможность отмены и изменения зависит от тарифа отеля. При бронировании обратите внимание на условия отмены — они указаны на странице выбора номера. Большинство отелей предлагают бесплатную отмену за 24–48 часов до заезда.'
	},
	{
		id: 3,
		title: 'Когда нужно оплачивать бронирование?',
		content:
			'Оплата зависит от выбранного тарифа. Некоторые отели берут оплату сразу при бронировании, другие — при заезде. Условия оплаты всегда указаны при выборе номера.'
	},
	{
		id: 4,
		title: 'Какие способы оплаты доступны?',
		content:
			'Мы принимаем банковские карты Visa, Mastercard и МИР, а также оплату через СБП. Все транзакции защищены SSL-шифрованием.'
	},
	{
		id: 5,
		title: 'Что делать, если возникла проблема при заезде?',
		content:
			'Свяжитесь с нашей службой поддержки в Telegram или по телефону. Мы работаем круглосуточно и поможем решить любой вопрос с отелем как можно быстрее.'
	},
	{
		id: 6,
		title: 'Включён ли завтрак в стоимость?',
		content:
			'Наличие завтрака зависит от выбранного тарифа и отеля. Эта информация всегда отображается при выборе номера. Вы можете отфильтровать отели с завтраком в параметрах поиска.'
	}
];

// ----- HOTELS PAGE: SEO BLOCK -----
export const hotelSeoBlock = {
	title: 'Бронирование отеля онлайн: руководство для путешественников',
	subTitle: 'От надёжных партнёров и авиакомпаний',
	content:
		'Ищете отель по всему миру? HiTickets помогает быстро найти варианты проживания, сравнить цены и выбрать оптимальный вариант по расположению, звёздам и удобствам. Вы можете выбрать отель в центре города для удобного передвижения или в тихом районе для отдыха.\n\nНа сайте доступны популярные направления: Париж, Рим, Барселона, Бангкок, Пхукет, Токио, Москва, Санкт-Петербург и Сочи. Сервис показывает всю важную информацию об отелях: возможность отмены бронирования, включённый завтрак, парковку и другие удобства. Бронируйте напрямую без скрытых комиссий и с гарантией лучшей цены.'
};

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
	href: AppHref;
	location: string;
	stars: number;
	rating: number;
	ratingLabel: string;
	reviews?: string;
	amenities: ResolvedAmenity[];
	price: number;
	images: string[];
}

const amenity = (code: string, label = code, iconUrl: string | null = null): ResolvedAmenity => ({
	code,
	label,
	iconUrl
});

const ALL_AMENITIES = [
	amenity('wifi', 'Wi-Fi'),
	amenity('tv', 'ТВ'),
	amenity('parking', 'Парковка'),
	amenity('pool', 'Бассейн'),
	amenity('restaurant', 'Ресторан'),
	amenity('spa', 'Спа'),
	amenity('fitness', 'Фитнес')
];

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
			amenities: [
				amenity('wifi', 'Wi-Fi'),
				amenity('tv', 'ТВ'),
				amenity('parking', 'Парковка'),
				amenity('restaurant', 'Ресторан')
			],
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
			amenities: [
				amenity('wifi', 'Wi-Fi'),
				amenity('tv', 'ТВ'),
				amenity('pool', 'Бассейн'),
				amenity('spa', 'Спа')
			],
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
			amenities: [
				amenity('wifi', 'Wi-Fi'),
				amenity('tv', 'ТВ'),
				amenity('parking', 'Парковка')
			],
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
	Москва: makeHotels('Москва', 'Россия'),
	'Санкт-Петербург': makeHotels('Санкт-Петербург', 'Россия'),
	Казань: makeHotels('Казань', 'Россия'),
	Екатеринбург: makeHotels('Екатеринбург', 'Россия'),
	Тула: makeHotels('Тула', 'Россия'),
	Архангельск: makeHotels('Архангельск', 'Россия'),
	Сочи: makeHotels('Сочи', 'Россия')
};

// ----- HOTEL REVIEWS -----

export interface HotelReviewData {
	id: string;
	hotelName: string;
	hotelHref: string;
	hotelImg: string;
	location: string;
	rating: number;
	ratingLabel: string;
	reviews: string;
	reviewerLabel: string;
	reviewStars: number;
	reviewText: string;
}

export const hotelReviews: HotelReviewData[] = [
	{
		id: 'review-1',
		hotelName: 'Rove La Mer Beach La...',
		hotelHref: '/hotels/rove-la-mer-beach',
		hotelImg: '/country-placeholder.png',
		location: 'Москва, Россия',
		rating: 8.5,
		ratingLabel: 'Превосходно',
		reviews: '37 отзывов',
		reviewerLabel: 'Отлично',
		reviewStars: 5,
		reviewText:
			'Номер (у нас был семейный с диваном и двумя кроватями) убирали ежедневно, всегда свежие полотенца, все поверхности сияют. Чистота и в самих помещениях, и на территории.'
	},
	{
		id: 'review-2',
		hotelName: 'Rove La Mer Beach La...',
		hotelHref: '/hotels/rove-la-mer-beach',
		hotelImg: '/country-placeholder.png',
		location: 'Москва, Россия',
		rating: 8.5,
		ratingLabel: 'Превосходно',
		reviews: '37 отзывов',
		reviewerLabel: 'Отлично',
		reviewStars: 5,
		reviewText:
			'На рецепции всегда помогали, улыбались, дали карту города и отметили интересные места.'
	},
	{
		id: 'review-3',
		hotelName: 'Rove La Mer Beach La...',
		hotelHref: '/hotels/rove-la-mer-beach',
		hotelImg: '/country-placeholder.png',
		location: 'Москва, Россия',
		rating: 8.5,
		ratingLabel: 'Превосходно',
		reviews: '37 отзывов',
		reviewerLabel: 'Отлично',
		reviewStars: 5,
		reviewText:
			'Отель находится в тихом переулке в историческом центре, но в 10 минутах ходьбы от главных достопримечательностей — Кремля, улицы Баумана. Шума с улицы совсем не было слышно.'
	},
	{
		id: 'review-4',
		hotelName: 'Rove La Mer Beach La...',
		hotelHref: '/hotels/rove-la-mer-beach',
		hotelImg: '/country-placeholder.png',
		location: 'Москва, Россия',
		rating: 8.5,
		ratingLabel: 'Превосходно',
		reviews: '37 отзывов',
		reviewerLabel: 'Отлично',
		reviewStars: 5,
		reviewText:
			'Номер (у нас был семейный с диваном и двумя кроватями) убирали ежедневно, всегда свежие полотенца, все поверхности сияют. Чистота и в самих помещениях, и на территории.'
	},
	{
		id: 'review-5',
		hotelName: 'Rove La Mer Beach La...',
		hotelHref: '/hotels/rove-la-mer-beach',
		hotelImg: '/country-placeholder.png',
		location: 'Москва, Россия',
		rating: 8.5,
		ratingLabel: 'Превосходно',
		reviews: '37 отзывов',
		reviewerLabel: 'Отлично',
		reviewStars: 5,
		reviewText:
			'Великолепный вид с террасы, завтрак разнообразный и вкусный. Персонал всегда на месте и готов помочь с любым вопросом.'
	}
];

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

// ----- HOTELS NAVIGATION BLOCK -----
export interface HotelNavItem {
	url: string;
	title: string;
}

export interface HotelNavSection {
	title: string;
	items: HotelNavItem[];
	twoColumns?: boolean;
}

export const hotelNavigationData: HotelNavSection[] = [
	{
		title: 'Популярные направления',
		items: [
			{ url: '/hotels/search?destination=sochi', title: 'Москва - Сочи' },
			{ url: '/hotels/search?destination=novosibirsk', title: 'Москва - Новосибирск' },
			{ url: '/hotels/search?destination=kaliningrad', title: 'Москва - Калининград' },
			{ url: '/hotels/search?destination=astana', title: 'Москва - Астана' },
			{ url: '/hotels/search?destination=makhachkala', title: 'Москва - Махачкала' },
			{ url: '/hotels/search?destination=yerevan', title: 'Москва - Ереван' },
			{ url: '/hotels/search?destination=antalya', title: 'Москва - Анталия' }
		]
	},
	{
		title: 'Отели рядом с достопримечательностями',
		items: [
			{
				url: '/hotels/wyndham-grand-plaza-royale-hangzhou',
				title: 'Wyndham Grand Plaza Royale Hangzhou'
			},
			{ url: '/hotels/wyndham-grand-tbilisi', title: 'Wyndham Grand Tbilisi' },
			{
				url: '/hotels/ramada-wyndham-tbilisi-old-city',
				title: 'Ramada by Wyndham Tbilisi Old City'
			},
			{ url: '/hotels/ramada-wyndham-tbilisi', title: 'Ramada by Wyndham Tbilisi' },
			{ url: '/hotels/microtel-wyndham-tbilisi', title: 'Microtel by Wyndham Tbilisi' },
			{ url: '/hotels/la-quinta-tbilisi', title: 'La Quinta by Wyndham Tbilisi' }
		]
	},
	{
		title: 'Рекомендации',
		twoColumns: true,
		items: [
			{ url: '/hotels/ritz-carlton-moscow', title: 'The Ritz-Carlton' },
			{ url: '/hotels/four-seasons-moscow', title: 'Four Seasons Hotel Moscow' },
			{ url: '/hotels/balchug-kempinski', title: 'Арт-отель «Балчуг Кемпински»' },
			{ url: '/hotels/lotte-hotel-moscow', title: 'Lotte Hotel Moscow' },
			{ url: '/hotels/national-moscow', title: 'Гостиница «Националь»' },
			{ url: '/hotels/metropol-moscow', title: 'Отель «Метрополь»' },
			{ url: '/hotels/swissotel-krasnye-holmy', title: 'Swissôtel Красные Холмы' },
			{ url: '/hotels/radisson-royal-moscow', title: 'Radisson Royal, Moscow' },
			{ url: '/hotels/marriott-moscow-grand', title: 'Moscow Marriott Grand Hotel' },
			{ url: '/hotels/hilton-moscow-leningradskaya', title: 'Hilton Moscow Leningradskaya' }
		]
	}
];

// ----- HOTELS SEARCH RESULTS -----

export interface HotelSearchResultData extends HotelCardData {
	roomType: string;
	bedType: string;
	mealPolicy: string;
	cancellationPolicy: string;
	paymentPolicy: string;
}

export const hotelSearchSortOptions = ['Рекомендуемые', 'По цене ↑', 'По цене ↓', 'По рейтингу'];

export const hotelSearchAmenityFilters = [
	'Wi-Fi',
	'Парковка',
	'Бассейн',
	'Фитнес',
	'Ресторан',
	'Спа',
	'Завтрак включён'
];

export const hotelSearchResults: HotelSearchResultData[] = [
	{
		id: 'search-1',
		name: 'Отель Movenpick Москва',
		href: '/hotels/movenpick-moscow',
		location: 'Международное шоссе, вл. 3, Химки',
		stars: 5,
		rating: 8.5,
		ratingLabel: 'Превосходно',
		reviews: '613 отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('pool', 'Бассейн'),
			amenity('spa', 'Спа'),
			amenity('parking', 'Парковка'),
			amenity('fitness', 'Фитнес')
		],
		price: 4000,
		images: ['/country-placeholder.png'],
		roomType: 'Двухместный номер Executive с видом на город',
		bedType: 'двухспальная кровать',
		mealPolicy: 'Питание не вкл.',
		cancellationPolicy: 'Возврат возможен',
		paymentPolicy: 'Оплата на месте'
	},
	{
		id: 'search-2',
		name: 'Four Seasons Hotel Moscow',
		href: '/hotels/four-seasons-moscow',
		location: 'Охотный ряд, 2, Москва',
		stars: 5,
		rating: 9.1,
		ratingLabel: 'Превосходно',
		reviews: '2,4k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('pool', 'Бассейн'),
			amenity('spa', 'Спа'),
			amenity('fitness', 'Фитнес')
		],
		price: 12500,
		images: ['/country-placeholder.png'],
		roomType: 'Делюкс с видом на Кремль',
		bedType: 'двухспальная кровать',
		mealPolicy: 'Завтрак включён',
		cancellationPolicy: 'Бесплатная отмена',
		paymentPolicy: 'Оплата сейчас'
	},
	{
		id: 'search-3',
		name: 'Radisson Blu Belorusskaya',
		href: '/hotels/radisson-blu-belorusskaya',
		location: 'Васильевская ул., 6, Москва',
		stars: 5,
		rating: 8.7,
		ratingLabel: 'Очень хорошо',
		reviews: '1,1k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('fitness', 'Фитнес'),
			amenity('parking', 'Парковка')
		],
		price: 6800,
		images: ['/country-placeholder.png'],
		roomType: 'Стандартный номер Superior',
		bedType: 'две раздельные кровати',
		mealPolicy: 'Питание не вкл.',
		cancellationPolicy: 'Возврат возможен',
		paymentPolicy: 'Оплата на месте'
	},
	{
		id: 'search-4',
		name: 'The Ritz-Carlton, Moscow',
		href: '/hotels/ritz-carlton-moscow',
		location: 'Тверская ул., 3, Москва',
		stars: 5,
		rating: 9.4,
		ratingLabel: 'Превосходно',
		reviews: '3,7k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('pool', 'Бассейн'),
			amenity('spa', 'Спа'),
			amenity('fitness', 'Фитнес'),
			amenity('parking', 'Парковка')
		],
		price: 18000,
		images: ['/country-placeholder.png'],
		roomType: 'Классический номер с видом на Кремль',
		bedType: 'двухспальная кровать King',
		mealPolicy: 'Завтрак включён',
		cancellationPolicy: 'Бесплатная отмена',
		paymentPolicy: 'Оплата сейчас'
	},
	{
		id: 'search-5',
		name: 'Marriott Royal Aurora',
		href: '/hotels/marriott-royal-aurora',
		location: 'Петровка ул., 11/20, Москва',
		stars: 5,
		rating: 8.9,
		ratingLabel: 'Превосходно',
		reviews: '987 отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('fitness', 'Фитнес'),
			amenity('spa', 'Спа')
		],
		price: 9200,
		images: ['/country-placeholder.png'],
		roomType: 'Номер Делюкс',
		bedType: 'двухспальная кровать',
		mealPolicy: 'Питание не вкл.',
		cancellationPolicy: 'Возврат возможен',
		paymentPolicy: 'Оплата на месте'
	},
	{
		id: 'search-6',
		name: 'Hilton Moscow Leningradskaya',
		href: '/hotels/hilton-moscow-leningradskaya',
		location: 'Каланчёвская ул., 21/40, Москва',
		stars: 4,
		rating: 8.3,
		ratingLabel: 'Отлично',
		reviews: '1,8k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('fitness', 'Фитнес')
		],
		price: 5400,
		images: ['/country-placeholder.png'],
		roomType: 'Стандартный двухместный номер',
		bedType: 'две раздельные кровати',
		mealPolicy: 'Питание не вкл.',
		cancellationPolicy: 'Без возврата',
		paymentPolicy: 'Оплата сейчас'
	},
	{
		id: 'search-7',
		name: 'Swissôtel Красные Холмы',
		href: '/hotels/swissotel-krasnye-holmy',
		location: 'Космодамианская наб., 52/6, Москва',
		stars: 5,
		rating: 8.6,
		ratingLabel: 'Очень хорошо',
		reviews: '756 отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('pool', 'Бассейн'),
			amenity('fitness', 'Фитнес'),
			amenity('spa', 'Спа')
		],
		price: 7100,
		images: ['/country-placeholder.png'],
		roomType: 'Номер с видом на реку',
		bedType: 'двухспальная кровать King',
		mealPolicy: 'Завтрак включён',
		cancellationPolicy: 'Возврат возможен',
		paymentPolicy: 'Оплата на месте'
	},
	{
		id: 'search-8',
		name: 'Novotel Moscow Centre',
		href: '/hotels/novotel-moscow-centre',
		location: 'Новослободская ул., 23, Москва',
		stars: 4,
		rating: 8.1,
		ratingLabel: 'Отлично',
		reviews: '2,1k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('fitness', 'Фитнес'),
			amenity('parking', 'Парковка')
		],
		price: 4800,
		images: ['/country-placeholder.png'],
		roomType: 'Стандартный номер Superior',
		bedType: 'двухспальная кровать',
		mealPolicy: 'Питание не вкл.',
		cancellationPolicy: 'Бесплатная отмена',
		paymentPolicy: 'Оплата на месте'
	},
	{
		id: 'search-9',
		name: 'Holiday Inn Moscow Suschevsky',
		href: '/hotels/holiday-inn-suschevsky',
		location: 'Сущёвский вал, 74, Москва',
		stars: 4,
		rating: 7.8,
		ratingLabel: 'Хорошо',
		reviews: '1,3k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('fitness', 'Фитнес')
		],
		price: 3600,
		images: ['/country-placeholder.png'],
		roomType: 'Стандартный двухместный',
		bedType: 'две раздельные кровати',
		mealPolicy: 'Питание не вкл.',
		cancellationPolicy: 'Возврат возможен',
		paymentPolicy: 'Оплата на месте'
	},
	{
		id: 'search-10',
		name: 'Lotte Hotel Moscow',
		href: '/hotels/lotte-hotel-moscow',
		location: 'Новинский бульвар, 8, Москва',
		stars: 5,
		rating: 9.0,
		ratingLabel: 'Превосходно',
		reviews: '4,2k отзывов',
		amenities: [
			amenity('wifi', 'Wi-Fi'),
			amenity('restaurant', 'Ресторан'),
			amenity('pool', 'Бассейн'),
			amenity('spa', 'Спа'),
			amenity('fitness', 'Фитнес'),
			amenity('parking', 'Парковка')
		],
		price: 11000,
		images: ['/country-placeholder.png'],
		roomType: 'Делюкс с городским видом',
		bedType: 'двухспальная кровать King',
		mealPolicy: 'Завтрак включён',
		cancellationPolicy: 'Бесплатная отмена',
		paymentPolicy: 'Оплата на месте'
	}
];
