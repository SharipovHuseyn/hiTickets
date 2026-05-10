// --- Request Types ---

/** A single room's guest configuration for hotel search. */
export interface GuestRoom {
	adults: number; // 1-6
	children?: number[]; // ages 0-17, max 4
}

/** Parameters for searching hotels in a city. */
export interface HotelSearchRequest {
	/** ETG region ID (preferred — skips city lookup) */
	regionId?: number;
	/** IATA city code (used if regionId not provided) */
	cityCode?: string;
	/** Single hotel ID for direct hotel search */
	hid?: number;
	checkin: string; // 'YYYY-MM-DD'
	checkout: string; // 'YYYY-MM-DD'
	guests: GuestRoom[];
	residency?: string; // ISO 3166-1 alpha-2, default 'ru'
	currency?: string; // ISO 4217, default 'RUB'
	locale?: string; // 'ru' | 'en'
	amenities?: string[]; // filter by amenities
}

/** Parameters for loading a single hotel page with pricing. */
export interface HotelPageRequest {
	checkin: string;
	checkout: string;
	adults: number;
	children?: number[];
	residency?: string;
	currency?: string;
	locale?: string;
}

// --- Response Types ---

/** Metadata returned with hotel search results. */
export interface SearchMeta {
	total: number;
	regionId: number;
}

/** Metadata returned with a single hotel page. */
export interface PageMeta {
	hid: string;
}

/** Top-level response from the hotel search endpoint. */
export interface HotelSearchResponse {
	success: true;
	meta: SearchMeta;
	data: {
		hotels: HotelSearchCard[];
		currency: string;
	};
}

/** Top-level response from the hotel page endpoint. */
export interface HotelPageResponse {
	success: true;
	meta: PageMeta;
	data: HotelPageData;
}

// --- Entity Types ---

/** A hotel card returned in search results. */
export interface HotelSearchCard {
	hid: number;
	hotel: HotelStatic | null;
	rate: HotelRate;
	reviews: ReviewSummary;
	pois: PoiItem[];
}

/** Resolved amenity-like record with icon URL from CMS */
export interface ResolvedAmenity {
	code: string;
	label: string;
	iconUrl: string | null;
}

/** Resolved room amenity with icon URL from CMS */
export type ResolvedRoomAmenity = ResolvedAmenity;

/** Resolved metapolicy with icon URL from CMS */
export type ResolvedMetapolicy = ResolvedAmenity;

/** Static hotel information (name, photos, location, amenities). */
export interface HotelStatic {
	hid: number;
	name: string | null;
	starRating: number | null;
	primaryPhoto: string | null;
	images: string[];
	address: string | null;
	kind: string | null;
	latitude: number | null;
	longitude: number | null;
	amenities: ResolvedAmenity[];
	roomAmenities?: ResolvedRoomAmenity[]; // amenities from first room group with resolved icons
	metapolicies?: ResolvedMetapolicy[];
}

/** Pricing and booking info for the cheapest available rate. */
export interface HotelRate {
	price: number | null; // null if isPackage=true
	currency: string | null; // null if isPackage=true
	matchHash: string | null;
	bookHash: string | null;
	isPackage: boolean;
	/** Meal type code: 'ro'|'breakfast'|'half'|'full'|'all' (null if not available in SERP) */
	meal?: string | null;
	/** True if free cancellation is available */
	freeCancellation?: boolean | null;
	/** Payment type: 'now' | 'at_property' | null */
	paymentType?: string | null;
}

/** Aggregated review score and count. */
export interface ReviewSummary {
	averageRating: number | null;
	reviewCount: number | null;
}

/** A nearby point of interest with distance from the hotel. */
export interface PoiItem {
	name: string;
	type: string;
	distance: number; // meters
}

// --- Hotel Page Data Types ---

/** Full hotel data for the detail/page view. */
export interface HotelPageData {
	hid: string;
	name: string | null;
	starRating: number | null;
	images: string[];
	address: string | null;
	kind: string | null;
	description: DescriptionSection[];
	amenities: ResolvedAmenity[];
	checkInTime: string | null;
	checkOutTime: string | null;
	latitude: number | null;
	longitude: number | null;
	soldOut: boolean;
	rates: RoomRate[];
	affiliateUrl: string;
	bookHash: string | null;
	reviews: HotelReview[];
	pois: PoiItem[];
	roomGroups: RoomGroupInfo[];
}

/** A specific room rate option with pricing and cancellation details. */
export interface RoomRate {
	roomName: string;
	boardType: string; // 'ro'|'bb'|'hb'|'fb'|'ai'
	price: number;
	currency: string;
	taxesIncluded: boolean;
	cancellationPolicy: 'refundable' | 'non-refundable';
	freeCancellationBefore: string | null;
	matchHash: string;
	bookHash: string;
	isPackage: boolean;
}

/** A titled section of the hotel description. */
export interface DescriptionSection {
	title: string;
	paragraphs: string[];
}

/** A single guest review for a hotel. */
export interface HotelReview {
	author: string | null;
	date: string | null;
	rating: number | null;
	text: string;
}

/** Room group metadata (name, photos, per-room amenities). */
export interface RoomGroupInfo {
	id: number;
	name: string;
	images: string[];
	amenities: string[];
}

// --- Store Types ---

/** Possible states for async data stores. */
export type StoreStatus = 'idle' | 'loading' | 'success' | 'error';

/** Reactive state for the hotel search results store. */
export interface HotelSearchState {
	status: StoreStatus;
	params: HotelSearchRequest | null;
	results: HotelSearchCard[];
	total: number;
	currency: string;
	error: string | null;
}

/** Reactive state for the hotel detail page store. */
export interface HotelPageState {
	status: StoreStatus;
	hid: string | null;
	data: HotelPageData | null;
	error: string | null;
}

// --- UI Helpers ---

/**
 * Returns a human-readable rating label based on numeric rating.
 * Uses a Russian-language scale.
 */
export function formatRatingLabel(rating: number): string {
	if (rating >= 9) return 'Превосходно';
	if (rating >= 8) return 'Отлично';
	if (rating >= 7) return 'Очень хорошо';
	if (rating >= 6) return 'Хорошо';
	if (rating >= 5) return 'Нормально';
	return 'Удовлетворительно';
}
