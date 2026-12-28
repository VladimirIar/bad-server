import { ordersActions, ordersSelector } from '@slices/orders'
import { useActionCreators, useDispatch, useSelector } from '@store/hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchOrdersWithFilters } from '../../services/slice/orders/thunk'
import { AppRoute } from '../../utils/constants'
import Filter from '../filter'
import styles from './admin.module.scss'
import { ordersFilterFields } from './helpers/ordersFilterFields'
import { StatusType } from '@types'
import {
    FilterValues,
    getFilterQueryParams,
} from '../filter/helpers/filter-values'

export default function AdminFilterOrders() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [_, setSearchParams] = useSearchParams()

    const { updateFilter, clearFilters } = useActionCreators(ordersActions)
    const filterOrderOption = useSelector(ordersSelector.selectFilterOption)

    const handleFilter = (filters: FilterValues) => {
        const queryParams = getFilterQueryParams(filters)

        const status =
            Object.values(StatusType).find(
                (value) => value === queryParams.status
            ) ?? ''

        updateFilter({
            orderDateFrom: queryParams.orderDateFrom ?? '',
            orderDateTo: queryParams.orderDateTo ?? '',
            totalAmountFrom: Number(queryParams.totalAmountFrom ?? 0),
            totalAmountTo: Number(queryParams.totalAmountTo ?? 0),
            status,
            search: queryParams.search ?? '',
        })

        setSearchParams(queryParams)

        navigate(
            `${AppRoute.AdminOrders}?${new URLSearchParams(
                queryParams
            ).toString()}`
        )
    }

    const handleClearFilters = () => {
        dispatch(clearFilters())
        setSearchParams({})
        dispatch(fetchOrdersWithFilters({}))
        navigate(AppRoute.AdminOrders)
    }

    return (
        <>
            <h2 className={styles.admin__title}>Фильтры</h2>
            <Filter
                fields={ordersFilterFields}
                onFilter={handleFilter}
                onClear={handleClearFilters}
                defaultValue={filterOrderOption}
            />
        </>
    )
}
