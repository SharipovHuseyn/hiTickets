// cms/src/integrations/etg/transformers/index.ts

export {
	HotelDumpTransformer,
	hotelDumpTransformer,
	type PayloadHotel,
} from './hotel-transformer'

export {
	ReviewDumpTransformer,
	reviewDumpTransformer,
	type PayloadReview,
	type PayloadReviewRecord,
} from './review-transformer'

export {
	PoiDumpTransformer,
	poiDumpTransformer,
	type PayloadPoi,
} from './poi-transformer'
