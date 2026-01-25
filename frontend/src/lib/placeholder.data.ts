export const airlinesData = [
	{
		id: '1',
		name: 'Аэрофлот',
		code: 'SU',
		logo: null
	},
	{
		id: '2',
		name: 'Turkish Airlines',
		code: 'TK',
		logo: null
	},
	{
		id: '3',
		name: 'Emirates',
		code: 'EK',
		logo: null
	},
	{
		id: '4',
		name: 'S7 Airlines',
		code: 'S7',
		logo: null
	},
	{
		id: '5',
		name: 'Россия',
		code: 'FV',
		logo: null
	},
	{
		id: '6',
		name: 'Egypt Air',
		code: 'MS',
		logo: null
	},
	{
		id: '7',
		name: 'Qatar Airways',
		code: 'QR',
		logo: null
	},
	{
		id: '8',
		name: 'Vietnam Airlines',
		code: 'VN',
		logo: null
	},
	{
		id: '9',
		name: 'EasyJet',
		code: 'U2',
		logo: null
	},
	{
		id: '10',
		name: 'Lufthansa',
		code: 'LH',
		logo: null
	},
	{
		id: '11',
		name: 'ЮТэйр',
		code: 'UT',
		logo: null
	},
	{
		id: '12',
		name: 'Austrian Airlines',
		code: 'OS',
		logo: null
	}
];

export const countries = {
	title: 'Страны',
	button: { label: 'Все страны', url: '/countries' },

	items: [
		{ url: '/', title: 'Турция' },
		{ url: '/', title: 'Таиланд' },
		{ url: '/', title: 'Италия' },
		{ url: '/', title: 'Франция' },
		{ url: '/', title: 'Германия' },
		{ url: '/', title: 'Чехия' },
		{ url: '/', title: 'Греция' }
	]
};

export const cities = {
	title: 'Города',
	button: { label: 'Все города', url: '/cities' },

	items: [
		{ url: '/', title: 'Москва' },
		{ url: '/', title: 'Санкт-Петербург' },
		{ url: '/', title: 'Пхукет' },
		{ url: '/', title: 'Шанхай' },
		{ url: '/', title: 'Анталия' },
		{ url: '/', title: 'Стамбул' },
		{ url: '/', title: 'Сеул' }
	]
};

export const popularCities = [
	{ city: 'Москва', country: 'Россия' },
	{ city: 'Париж', country: 'Франция' },
	{ city: 'Лондон', country: 'Великобритания' },
	{ city: 'Токио', country: 'Япония' },
	{ city: 'Берлин', country: 'Германия' },
	{ city: 'Рим', country: 'Италия' },
	{ city: 'Мадрид', country: 'Испания' },
	{ city: 'Пекин', country: 'Китай' },
	{ city: 'Дубай', country: 'ОАЭ' },
	{ city: 'Сеул', country: 'Южная Корея' },
	{ city: 'Стамбул', country: 'Турция' },
	{ city: 'Вена', country: 'Австрия' },
	{ city: 'Прага', country: 'Чехия' },
	{ city: 'Бангкок', country: 'Таиланд' },
	{ city: 'Амстердам', country: 'Нидерланды' },
	{ city: 'Сингапур', country: 'Сингапур' }
];

// ---- FLIGHTS PAGE COUNTRY ALPHABETICAL LIST -----
export const countryAlphabetical = [
	'Австралия',
	'Австрия',
	'Азербайджан',
	'Албания',
	'Алжир',
	'Аргентина',
	'Армения',
	'Афганистан',
	'Бангладеш',
	'Беларусь',
	'Бельгия',
	'Болгария',
	'Бразилия',
	'Великобритания',
	'Венгрия',
	'Венесуэла',
	'Вьетнам',
	'Гаити',
	'Гана',
	'Германия',
	'Гонконг',
	'Греция',
	'Грузия',
	'Дания',
	'Египет',
	'Израиль',
	'Индия',
	'Индонезия',
	'Иордания',
	'Ирак',
	'Иран',
	'Ирландия',
	'Исландия',
	'Испания',
	'Италия',
	'Казахстан',
	'Камбоджа',
	'Канада',
	'Катар',
	'Кения',
	'Кипр',
	'Киргизия',
	'Китай',
	'Колумбия',
	'Куба',
	'Латвия',
	'Ливан',
	'Литва',
	'Люксембург',
	'Малайзия',
	'Мальдивы',
	'Мальта',
	'Марокко',
	'Мексика',
	'Нидерланды',
	'Новая Зеландия',
	'Норвегия',
	'ОАЭ',
	'Пакистан',
	'Перу',
	'Польша',
	'Португалия',
	'Россия',
	'Румыния',
	'Саудовская Аравия',
	'Сербия',
	'Сингапур',
	'Словакия',
	'Словения',
	'США',
	'Таджикистан',
	'Таиланд',
	'Тунис',
	'Туркменистан',
	'Турция',
	'Узбекистан',
	'Украина',
	'Филиппины',
	'Финляндия',
	'Франция',
	'Хорватия',
	'Черногория',
	'Чехия',
	'Чили',
	'Швейцария',
	'Швеция',
	'Шри-Ланка',
	'Эстония',
	'Эфиопия',
	'ЮАР',
	'Южная Корея',
	'Япония'
];

export const airlines = {
	title: 'Авиалинии',
	button: { label: 'Все авиалинии', url: '/airlines' },
	items: [
		{ id: '1', name: 'Аэрофлот', slug: 'SU', iataCode: 'SU', url: '/', title: 'Аэрофлот', updatedAt: '2024-01-01', createdAt: '2024-01-01' },
		{ id: '2', name: 'S7 Airlines', slug: 'S7', iataCode: 'S7', url: '/', title: 'S7 Airlines', updatedAt: '2024-01-01', createdAt: '2024-01-01' },
		{ id: '3', name: 'Emirates', slug: 'EK', iataCode: 'EK', url: '/', title: 'Emirates', updatedAt: '2024-01-01', createdAt: '2024-01-01' },
		{ id: '4', name: 'Qatar Airways', slug: 'QR', iataCode: 'QR', url: '/', title: 'Qatar Airways', updatedAt: '2024-01-01', createdAt: '2024-01-01' },
		{ id: '5', name: 'flydubai', slug: 'FZ', iataCode: 'FZ', url: '/', title: 'flydubai', updatedAt: '2024-01-01', createdAt: '2024-01-01' },
		{ id: '6', name: 'Turkish Airlines', slug: 'TK', iataCode: 'TK', url: '/', title: 'Turkish Airlines', updatedAt: '2024-01-01', createdAt: '2024-01-01' },
		{ id: '7', name: 'Победа', slug: 'D8', iataCode: 'D8', url: '/', title: 'Победа', updatedAt: '2024-01-01', createdAt: '2024-01-01' }
	]
};



export const airports = {
	title: 'Аэропорты',
	button: { label: 'Все аэропорты', url: '/airports' },
	items: [
		{ url: '/', title: 'Шереметьево' },
		{ url: '/', title: 'Домодедово' },
		{ url: '/', title: 'Внуково' },
		{ url: '/', title: 'Жуковский' },
		{ url: '/', title: 'Пулково' },
		{ url: '/', title: 'Кольцово' },
		{ url: '/', title: 'Пашковский' }
	]
};

export const routes = {
	title: 'Маршруты',
	button: { label: 'Все маршруты', url: '/routes' },
	items: [
		{ url: '/', title: 'Москва - Сочи' },
		{ url: '/', title: 'Москва - Новосибирск' },
		{ url: '/', title: 'Москва - Калининград' },
		{ url: '/', title: 'Москва - Астана' },
		{ url: '/', title: 'Москва - Махачкала' },
		{ url: '/', title: 'Москва - Ереван' },
		{ url: '/', title: 'Москва - Анталия' }
	]
};

export const airportData = [
	{ name: 'Авалон', city: 'Мельбурн' },
	{ name: 'Аванг', city: 'Котабато' },
	{ name: 'Акрон-Кантон', city: 'Акрон' },
	{ name: 'Аль-Мактум', city: 'Дубай' },
	{ name: 'Авалон', city: 'Мельбурн' },
	{ name: 'Аванг', city: 'Котабато' },
	{ name: 'Акрон-Кантон', city: 'Акрон' },
	{ name: 'Аль-Мактум', city: 'Дубай' },
	{ name: 'Авалон', city: 'Мельбурн' },
	{ name: 'Аванг', city: 'Котабато' },
	{ name: 'Акрон-Кантон', city: 'Акрон' },
	{ name: 'Аль-Мактум', city: 'Дубай' }
];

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

import { updated } from '$app/state';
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
