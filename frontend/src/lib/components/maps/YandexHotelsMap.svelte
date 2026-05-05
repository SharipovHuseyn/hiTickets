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

	const DEFAULT_MAP_CENTER: [number, number] = [55.751244, 37.618423];
	const DEFAULT_MAP_ZOOM = 10;
	const SINGLE_RESULT_ZOOM = 14;
	const MAP_SYNC_OPTIONS = { checkZoomRange: true, zoomMargin: 32 };
	const MAP_SYNC_DEBOUNCE_MS = 120;
	const DESKTOP_MEDIA_QUERY = '(min-width: 1600px)';
	const MAP_BALLOON_TEMPLATE = `
		<div style="position:relative;width:369px;height:129px;background:#FFFFFF;border-radius:13px;overflow:hidden;box-shadow:0 12px 28px rgba(16,24,40,0.16);font-family:inherit;">
			<a href="{{ properties.href }}" style="display:grid;grid-template-columns:148px 1fr;width:100%;height:100%;text-decoration:none;">
				<div style="width:148px;height:129px;background:#515151;overflow:hidden;border-radius:13px 0 0 13px;">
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
	let placemarkBalloonLayout: unknown = null;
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
				preset: 'islands#blueDotIcon',
				hideIconOnBalloonOpen: false,
				balloonShadow: false,
				balloonPanelMaxMapArea: Infinity,
				balloonMaxWidth: 369,
				balloonContentLayout: placemarkBalloonLayout,
				balloonPanelContentLayout: placemarkBalloonLayout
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
			clusterDisableClickZoom: false,
			useMapMargin: true,
			zoomMargin: 32,
			preset: 'islands#invertedBlueClusterIcons'
		});

		map.geoObjects.add(clusterer);

		return {
			map,
			clusterer,
			placemarksById: new Map(),
			lastViewportSignature: null
		};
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
				placemarkBalloonLayout = maps.templateLayoutFactory.createClass(MAP_BALLOON_TEMPLATE);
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
