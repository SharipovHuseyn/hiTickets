<script lang="ts">
	import { onMount } from 'svelte';
	import { PUBLIC_YANDEX_MAP_KEY } from '$env/static/public';
	import { cn } from '$lib/utils.js';
	import { loadYandexMaps } from '$lib/maps/yandex-loader';
	import type {
		YandexClusterer,
		YandexHotelMapPoint,
		YandexMapInstance,
		YandexMapsNamespace,
		YandexPlacemark
	} from '$lib/types/yandex-maps';

	interface MapPlacemarkState {
		placemark: YandexPlacemark;
		signature: string;
	}

	interface MapViewInstance {
		map: YandexMapInstance;
		clusterer: YandexClusterer;
		placemarksById: Map<number, MapPlacemarkState>;
		lastViewportSignature: string | null;
	}

	interface YandexClusterClickEvent {
		get: (name: string) => unknown;
	}

	const DEFAULT_MAP_CENTER: [number, number] = [55.751244, 37.618423];
	const DEFAULT_MAP_ZOOM = 10;
	const SINGLE_RESULT_ZOOM = 14;
	const MAP_SYNC_OPTIONS = { checkZoomRange: true, zoomMargin: 32 };
	const MAP_SYNC_DEBOUNCE_MS = 120;
	const DESKTOP_MEDIA_QUERY = '(min-width: 1600px)';
	const MAP_PINPOINT_TEMPLATE = `
		<div class="hotel-map-pinpoint" aria-hidden="true">
			<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
				<circle cx="22.5" cy="20.5" r="7.5" fill="white"/>
				<mask id="hotel-map-pinpoint-mask" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
					<rect width="47.4297" height="47.4297" fill="#D9D9D9"/>
				</mask>
				<g mask="url(#hotel-map-pinpoint-mask)">
					<path d="M23.7149 23.7148C24.8019 23.7148 25.7323 23.3278 26.5064 22.5538C27.2804 21.7798 27.6674 20.8493 27.6674 19.7623C27.6674 18.6754 27.2804 17.7449 26.5064 16.9709C25.7323 16.1969 24.8019 15.8099 23.7149 15.8099C22.628 15.8099 21.6975 16.1969 20.9235 16.9709C20.1495 17.7449 19.7625 18.6754 19.7625 19.7623C19.7625 20.8493 20.1495 21.7798 20.9235 22.5538C21.6975 23.3278 22.628 23.7148 23.7149 23.7148ZM23.7149 43.4772C18.412 38.9648 14.4513 34.7735 11.8328 30.9034C9.21429 27.0333 7.90503 23.4513 7.90503 20.1576C7.90503 15.217 9.49425 11.281 12.6727 8.34958C15.8511 5.41816 19.5319 3.95245 23.7149 3.95245C27.898 3.95245 31.5787 5.41816 34.7572 8.34958C37.9356 11.281 39.5248 15.217 39.5248 20.1576C39.5248 23.4513 38.2156 27.0333 35.597 30.9034C32.9785 34.7735 29.0178 38.9648 23.7149 43.4772Z" fill="#1A63FF"/>
				</g>
			</svg>
		</div>
	`;
	const MAP_CLUSTER_TEMPLATE = `
		<div class="hotel-map-cluster">{{ properties.geoObjects.length }}</div>
	`;
	const MAP_BALLOON_LAYOUT_TEMPLATE = `
		<div class="hotel-map-balloon-shell">
			<div class="hotel-map-balloon-shell__surface">
				$[[options.contentLayout observeSize minWidth=369 maxWidth=369]]
			</div>
			<div class="hotel-map-balloon-shell__pointer"></div>
		</div>
	`;
	const MAP_BALLOON_TEMPLATE = `
		<div style="position:relative;width:369px;height:129px;background:#FFFFFF;overflow:hidden;font-family:inherit;">
			<a href="{{ properties.href }}" style="display:grid;grid-template-columns:148px 1fr;width:100%;height:100%;text-decoration:none;">
				<div style="width:148px;height:129px;background:#515151;overflow:hidden;">
					<img src="{{ properties.imageUrl }}" alt="{{ properties.name }}" style="display:block;width:148px;height:129px;object-fit:cover;" />
				</div>
				<div style="display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:15px 15px 15px 15px;min-width:0;">
					<div style="max-width:191px;font-size:18px;line-height:1.12;font-weight:600;color:#1D1D1B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
						{{ properties.name }}
					</div>
					{% if properties.starsText %}
						<div style="font-size:15px;line-height:1;color:#E27618;letter-spacing:1px;">{{ properties.starsText }}</div>
					{% endif %}
					{% if properties.address %}
						<div style="max-width:191px;font-size:14px;line-height:1.35;color:#989898;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;">
							{{ properties.address }}
						</div>
					{% endif %}
				</div>
			</a>
		</div>
	`;

	let {
		points = [],
		enabled = true,
		desktopOnly = false,
		className = ''
	}: {
		points: YandexHotelMapPoint[];
		enabled?: boolean;
		desktopOnly?: boolean;
		className?: string;
	} = $props();

	let isDesktopViewport = $state(false);
	const isActive = $derived(enabled && (!desktopOnly || isDesktopViewport));

	let mapApiReady = $state(false);
	let mapLoadError = $state<string | null>(null);
	let mapContainer = $state<HTMLDivElement | null>(null);
	let yandexMaps: YandexMapsNamespace | null = null;
	let placemarkIconLayout: unknown = null;
	let clusterIconLayout: unknown = null;
	let placemarkBalloonLayout: unknown = null;
	let placemarkBalloonContentLayout: unknown = null;
	let mapView = $state<MapViewInstance | null>(null);

	function destroyMapView() {
		mapView?.map.destroy();
		mapView = null;
	}

	function getPlacemarkSignature(point: YandexHotelMapPoint): string {
		const [lat, lng] = point.coordinates;
		return `${point.id}|${lat.toFixed(6)}|${lng.toFixed(6)}|${point.name}|${point.address ?? ''}|${point.imageUrl}|${point.starsText}|${point.href}`;
	}

	function getViewportSignature(sourcePoints: YandexHotelMapPoint[]): string {
		if (sourcePoints.length === 0) return 'empty';
		return sourcePoints
			.map((point) => {
				const [lat, lng] = point.coordinates;
				return `${point.id}:${lat.toFixed(6)}:${lng.toFixed(6)}`;
			})
			.sort()
			.join(',');
	}

	function createPlacemark(point: YandexHotelMapPoint): YandexPlacemark {
		return new yandexMaps!.Placemark(
			point.coordinates,
			{
				hintContent: point.name,
				name: point.name,
				address: point.address,
				imageUrl: point.imageUrl,
				starsText: point.starsText,
				href: point.href
			},
			{
				iconLayout: placemarkIconLayout,
				iconOffset: [-24, -44],
				iconShape: {
					type: 'Rectangle',
					coordinates: [
						[0, 0],
						[48, 48]
					]
				},
				hideIconOnBalloonOpen: false,
				balloonShadow: false,
				// Keep the default balloon anchored to the marker instead of switching to panel mode.
				balloonPanelMaxMapArea: 0,
				balloonCloseButton: false,
				balloonMaxWidth: 369,
				balloonLayout: placemarkBalloonLayout,
				balloonContentLayout: placemarkBalloonContentLayout
			}
		);
	}

	function createMapInstance(container: HTMLDivElement): MapViewInstance | null {
		if (!yandexMaps) return null;

		const map = new yandexMaps.Map(container, {
			center: points[0]?.coordinates ?? DEFAULT_MAP_CENTER,
			zoom: points.length > 0 ? SINGLE_RESULT_ZOOM : DEFAULT_MAP_ZOOM
		});
		const clusterer = new yandexMaps.Clusterer({
			gridSize: 64,
			minClusterSize: 2,
			groupByCoordinates: false,
			hasBalloon: false,
			clusterDisableClickZoom: true,
			useMapMargin: true,
			zoomMargin: 32,
			clusterIconOffset: [-22, -22],
			clusterIconShape: {
				type: 'Circle',
				coordinates: [22, 22],
				radius: 22
			},
			clusterIconLayout: clusterIconLayout
		});

		map.geoObjects.add(clusterer);

		const view = {
			map,
			clusterer,
			placemarksById: new Map(),
			lastViewportSignature: null
		};

		bindClusterClickZoom(view);

		return view;
	}

	function bindClusterClickZoom(view: MapViewInstance) {
		const clustererWithEvents = view.clusterer as YandexClusterer & {
			events?: {
				add: (eventName: string, handler: (event: YandexClusterClickEvent) => void) => void;
			};
		};

		clustererWithEvents.events?.add('click', (event) => {
			const cluster = event.get('target') as { getBounds?: () => ReturnType<YandexClusterer['getBounds']> } | null;
			const bounds = cluster?.getBounds?.();
			if (!bounds) return;

			view.map.setBounds(bounds, MAP_SYNC_OPTIONS);
			fitMapToViewport(view);
		});
	}

	function syncMapMarkers(view: MapViewInstance | null): boolean {
		if (!view || !yandexMaps) return false;

		const nextPoints = new Map(points.map((point) => [point.id, point] as const));

		for (const [id, state] of view.placemarksById) {
			if (nextPoints.has(id)) continue;
			view.clusterer.remove(state.placemark);
			view.placemarksById.delete(id);
		}

		const placemarksToAdd: YandexPlacemark[] = [];
		for (const point of points) {
			const nextSignature = getPlacemarkSignature(point);
			const currentState = view.placemarksById.get(point.id);

			if (!currentState) {
				const placemark = createPlacemark(point);
				placemarksToAdd.push(placemark);
				view.placemarksById.set(point.id, { placemark, signature: nextSignature });
				continue;
			}

			if (currentState.signature !== nextSignature) {
				view.clusterer.remove(currentState.placemark);
				const placemark = createPlacemark(point);
				placemarksToAdd.push(placemark);
				view.placemarksById.set(point.id, { placemark, signature: nextSignature });
			}
		}

		if (placemarksToAdd.length > 0) {
			view.clusterer.add(placemarksToAdd);
		}

		const nextViewportSignature = getViewportSignature(points);
		if (view.lastViewportSignature === nextViewportSignature) {
			return false;
		}

		view.lastViewportSignature = nextViewportSignature;

		if (points.length === 0) {
			view.map.setCenter(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);
			return true;
		}

		if (points.length === 1) {
			view.map.setCenter(points[0].coordinates, SINGLE_RESULT_ZOOM);
			return true;
		}

		const bounds = view.clusterer.getBounds();
		if (bounds) {
			view.map.setBounds(bounds, MAP_SYNC_OPTIONS);
			return true;
		}

		return false;
	}

	function fitMapToViewport(view: MapViewInstance | null) {
		if (!view) return;
		window.requestAnimationFrame(() => {
			view.map.container.fitToViewport();
		});
	}

	$effect(() => {
		if (isActive) return;
		destroyMapView();
	});

	$effect(() => {
		if (!isActive) return;
		if (!PUBLIC_YANDEX_MAP_KEY) {
			mapLoadError = 'Не задан PUBLIC_YANDEX_MAP_KEY';
			return;
		}
		if (mapApiReady || yandexMaps) return;

		let cancelled = false;

		void loadYandexMaps({ apiKey: PUBLIC_YANDEX_MAP_KEY })
			.then((maps) => {
				if (cancelled) return;
				yandexMaps = maps;
				placemarkIconLayout = maps.templateLayoutFactory.createClass(MAP_PINPOINT_TEMPLATE);
				clusterIconLayout = maps.templateLayoutFactory.createClass(MAP_CLUSTER_TEMPLATE);
				placemarkBalloonLayout = maps.templateLayoutFactory.createClass(MAP_BALLOON_LAYOUT_TEMPLATE);
				placemarkBalloonContentLayout = maps.templateLayoutFactory.createClass(MAP_BALLOON_TEMPLATE);
				mapApiReady = true;
				mapLoadError = null;
			})
			.catch((error) => {
				if (cancelled) return;
				mapLoadError = error instanceof Error ? error.message : 'Не удалось загрузить карту';
			});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		if (!isActive || !mapApiReady || !mapContainer) return;

		if (!mapView) {
			mapView = createMapInstance(mapContainer);
		}

		const timerId = window.setTimeout(() => {
			const viewportChanged = syncMapMarkers(mapView);
			if (viewportChanged) {
				fitMapToViewport(mapView);
			}
		}, MAP_SYNC_DEBOUNCE_MS);

		return () => {
			window.clearTimeout(timerId);
		};
	});

	onMount(() => {
		if (!desktopOnly) {
			isDesktopViewport = true;
			return () => {
				destroyMapView();
			};
		}

		const desktopMedia = window.matchMedia(DESKTOP_MEDIA_QUERY);
		const syncViewport = () => {
			isDesktopViewport = desktopMedia.matches;
		};

		syncViewport();
		desktopMedia.addEventListener('change', syncViewport);

		return () => {
			desktopMedia.removeEventListener('change', syncViewport);
			destroyMapView();
		};
	});
</script>

<div class={cn('relative overflow-hidden bg-gray-200 dark:bg-gray-700', className)}>
	<div bind:this={mapContainer} class="h-full w-full"></div>
	{#if !PUBLIC_YANDEX_MAP_KEY}
		<div
			class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90"
		>
			<span class="px-4 text-center text-[14px] text-gray-500"
				>Карта недоступна: не задан публичный API-ключ Yandex Maps</span
			>
		</div>
	{:else if mapLoadError}
		<div
			class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90"
		>
			<span class="px-4 text-center text-[14px] text-gray-500">{mapLoadError}</span>
		</div>
	{:else if !mapApiReady}
		<div
			class="absolute inset-0 flex items-center justify-center bg-gray-200/90 dark:bg-gray-700/90"
		>
			<span class="text-[14px] text-gray-400">Загрузка карты...</span>
		</div>
	{/if}
</div>

<style>
	:global(.hotel-map-pinpoint) {
		width: 48px;
		height: 48px;
		cursor: pointer;
	}

	:global(.hotel-map-pinpoint svg) {
		display: block;
	}

	:global(.hotel-map-cluster) {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		padding: 22px 26px;
		border-radius: 999px;
		background: #1a63ff;
		color: #ffffff;
		font-size: 16px;
		font-weight: 600;
		line-height: 1;
		box-sizing: border-box;
		box-shadow: 0 10px 24px rgba(26, 99, 255, 0.28);
		cursor: pointer;
	}

	:global(.hotel-map-balloon-shell) {
		position: relative;
		width: 369px;
		transform: translate(-50%, calc(-100% - 18px));
		pointer-events: auto;
	}

	:global(.hotel-map-balloon-shell__surface) {
		position: relative;
		z-index: 1;
		overflow: hidden;
		border-radius: 13px;
		background: #ffffff;
		box-shadow: 0 12px 28px rgba(16, 24, 40, 0.16);
	}

	:global(.hotel-map-balloon-shell__pointer) {
		position: absolute;
		left: 50%;
		bottom: -10px;
		width: 20px;
		height: 20px;
		background: #ffffff;
		transform: translateX(-50%) rotate(45deg);
		box-shadow: 6px 6px 18px rgba(16, 24, 40, 0.08);
	}
</style>
