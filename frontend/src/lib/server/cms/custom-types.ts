export interface PaginatedDocs<T> {
    docs: T[]
    totalDocs?: number
    limit?: number
    totalPages?: number
    page?: number | undefined
    pagingCounter?: number
    hasPrevPage?: boolean
    hasNextPage?: boolean
    prevPage?: number | null
    nextPage?: number | null
}

export interface SelectType {
    [key: string]: boolean
}