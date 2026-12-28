import { AsyncThunk } from '@reduxjs/toolkit'
import { AppThunkConfig, useDispatch, useSelector } from '@store/hooks'
import { RootState } from '@store/store'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

interface PaginationResponse {
    pagination: {
        totalPages: number
    }
}

interface PaginationResult<U> {
    data: U[]
    totalPages: number
    currentPage: number
    limit: number
    nextPage: () => void
    prevPage: () => void
    setPage: (page: number) => void
    setLimit: (limit: number) => void
}

type URLParams = Record<string, string | number | undefined>

const usePagination = <T extends PaginationResponse, U>(
    asyncAction: AsyncThunk<T, Record<string, unknown>, AppThunkConfig>,
    selector: (state: RootState) => U[],
    defaultLimit: number
): PaginationResult<U> => {
    const dispatch = useDispatch()
    const data = useSelector(selector)
    const [searchParams, setSearchParams] = useSearchParams()
    const [totalPages, setTotalPages] = useState<number>(1)

    const requestedPage = Number(searchParams.get('page'))

    const currentPage =
        Number.isSafeInteger(requestedPage) && requestedPage > 0
            ? requestedPage
            : 1

    const requestedLimit = Number(searchParams.get('limit'))

    const limit =
        Number.isSafeInteger(requestedLimit) && requestedLimit > 0
            ? requestedLimit
            : defaultLimit

    useEffect(() => {
        let cancelled = false

        const params = Object.fromEntries(searchParams.entries())

        dispatch(
            asyncAction({
                ...params,
                page: currentPage,
                limit,
            })
        ).then((response) => {
            if (cancelled || !asyncAction.fulfilled.match(response)) {
                return
            }

            const pages = Math.max(1, response.payload.pagination.totalPages)

            setTotalPages(pages)

            if (currentPage > pages) {
                const updatedParams = new URLSearchParams(searchParams)

                updatedParams.set('page', '1')
                updatedParams.set('limit', String(limit))

                setSearchParams(updatedParams)
            }
        })

        return () => {
            cancelled = true
        }
    }, [
        asyncAction,
        dispatch,
        currentPage,
        limit,
        searchParams,
        setSearchParams,
    ])

    const updateURL = (newParams: URLParams) => {
        const updatedParams = new URLSearchParams(searchParams)

        Object.entries(newParams).forEach(([key, value]) => {
            if (value !== undefined) {
                updatedParams.set(key, String(value))
            } else {
                updatedParams.delete(key)
            }
        })

        setSearchParams(updatedParams)
    }

    const nextPage = () => {
        if (currentPage < totalPages) {
            updateURL({
                page: currentPage + 1,
                limit,
            })
        }
    }

    const prevPage = () => {
        if (currentPage > 1) {
            updateURL({
                page: currentPage - 1,
                limit,
            })
        }
    }

    const setPage = (page: number) => {
        const newPage = Math.max(1, Math.min(page, totalPages))

        updateURL({
            page: newPage,
            limit,
        })
    }

    const setLimit = (newLimit: number) => {
        updateURL({
            page: 1,
            limit: newLimit,
        })
    }

    return {
        data,
        totalPages,
        currentPage,
        limit,
        nextPage,
        prevPage,
        setPage,
        setLimit,
    }
}

export default usePagination
