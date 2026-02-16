export type PageApiResponse<M, D> =
	| {
			success: true;
			meta: M;
			data: D;
	  }
	| {
			success: false;
			meta: Record<string, unknown>;
			error: ApiErrorResponse;
			data: D;
	  };

export interface ApiErrorResponse {
	code: string;
	message: string;
	statusCode: number;
}
