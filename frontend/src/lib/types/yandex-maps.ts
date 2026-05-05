export type MapCoordinates = [number, number];
export type MapBounds = [MapCoordinates, MapCoordinates];

export interface YandexHotelMapPoint {
	id: number;
	name: string;
	address: string | null;
	imageUrl: string;
	starsText: string;
	href: string;
	coordinates: MapCoordinates;
}

export interface YandexPlacemark {
	geometry: {
		getCoordinates: () => MapCoordinates;
	};
}

export interface YandexClusterer {
	add: (objects: YandexPlacemark[] | YandexPlacemark) => void;
	remove: (objects: YandexPlacemark[] | YandexPlacemark) => void;
	removeAll: () => void;
	getBounds: () => MapBounds | null;
}

export interface YandexGeoObjectCollection {
	add: (object: YandexClusterer | YandexPlacemark) => void;
}

export interface YandexMapInstance {
	geoObjects: YandexGeoObjectCollection;
	setBounds: (bounds: MapBounds, options?: Record<string, unknown>) => void;
	setCenter: (center: MapCoordinates, zoom?: number) => void;
	container: {
		fitToViewport: () => void;
	};
	destroy: () => void;
}

export interface YandexMapsNamespace {
	ready: (callback: () => void) => void;
	Map: new (
		container: HTMLElement | string,
		state: { center: MapCoordinates; zoom: number },
		options?: Record<string, unknown>
	) => YandexMapInstance;
	Clusterer: new (options?: Record<string, unknown>) => YandexClusterer;
	Placemark: new (
		coordinates: MapCoordinates,
		properties?: Record<string, unknown>,
		options?: Record<string, unknown>
	) => YandexPlacemark;
	templateLayoutFactory: {
		createClass: (template: string) => unknown;
	};
}
