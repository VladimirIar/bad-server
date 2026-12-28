import { FieldOption } from './types'

export type FilterValues = Record<
    string,
    string | number | FieldOption | undefined
>

export function getFilterQueryParams(
    filters: FilterValues
): Record<string, string> {
    const queryParams: Record<string, string> = {}

    Object.entries(filters).forEach(([key, value]) => {
        const rawValue = typeof value === 'object' ? value.value : value

        if (rawValue !== undefined && rawValue !== '' && rawValue !== 0) {
            queryParams[key] = String(rawValue)
        }
    })

    return queryParams
}
