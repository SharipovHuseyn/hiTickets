const FALLBACK_PLACEHOLDER_IMAGE = '/country-placeholder.png';

export function getHotelDestinationImage(
	destinationName: string,
	imgSrc?: string | null
): string {
	if (imgSrc) return imgSrc;

	return destinationName.trim()
		? `https://www.sourcesplash.com/i/random?q=${destinationName}`
		: FALLBACK_PLACEHOLDER_IMAGE;
}
