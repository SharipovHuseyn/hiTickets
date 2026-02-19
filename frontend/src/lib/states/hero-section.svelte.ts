import type {
	EnrichedEntity,
	NavigationMenuItem,
	RoutesNavigationItem
} from '../server/cms/flights-types';

type HeroSectionType = {
	title: string;
	description: string;
	image: {
		url: string;
		alt: string;
	};
	popularRoutes: RoutesNavigationItem[];
};

/**
 * Централизованное реактивное хранилище для параметров секции HeroSection
 * Используется во всех компонентах HeroSection для синхронизации данных и управления состоянием
 * Позволяет легко обновлять и получать доступ к данным секции из любого компонента, не передавая пропсы
 * Содержит реактивные переменные для заголовка, описания, изображения и других параметров секции
 * Обеспечивает единый источник правды для данных секции HeroSection в приложении
 */

export const heroSectionState: HeroSectionType = {
	title: 'Найдите лучшие авиабилеты по выгодным ценам',
	description: 'Сравнивайте цены на билеты от сотен авиакомпаний и бронируйте по лучшим тарифам',
	image: {
		url: '/header-placeholder.webp',
		alt: 'Путешественник с чемоданом на фоне самолета'
	},
	popularRoutes: [
		{
			origin: {},
			destination: {}
		}
	]
};
