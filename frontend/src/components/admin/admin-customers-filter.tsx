import { useActionCreators, useDispatch, useSelector } from '@store/hooks'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
    customersActions,
    customersSelector,
} from '../../services/slice/customers'
import { fetchCustomersWithFilters } from '../../services/slice/customers/thunk'
import { AppRoute } from '../../utils/constants'
import Filter from '../filter'
import styles from './admin.module.scss'
import { customersFilterFields } from './helpers/customersFilterFields'
import {
    FilterValues,
    getFilterQueryParams,
} from '../filter/helpers/filter-values'

export default function AdminFilterCustomers() {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const [_, setSearchParams] = useSearchParams()
    const { updateFilter, clearFilters } = useActionCreators(customersActions)
    const filterCustomersOption = useSelector(
        customersSelector.selectFilterOption
    )

    const handleFilter = (filters: FilterValues) => {
        const queryParams = getFilterQueryParams(filters)

        updateFilter({
            registrationDateFrom: queryParams.registrationDateFrom ?? '',
            registrationDateTo: queryParams.registrationDateTo ?? '',
            lastOrderDateFrom: queryParams.lastOrderDateFrom ?? '',
            lastOrderDateTo: queryParams.lastOrderDateTo ?? '',
            totalAmountFrom: Number(queryParams.totalAmountFrom ?? 0),
            totalAmountTo: Number(queryParams.totalAmountTo ?? 0),
            orderCountFrom: Number(queryParams.orderCountFrom ?? 0),
            orderCountTo: Number(queryParams.orderCountTo ?? 0),
            search: queryParams.search ?? '',
        })

        setSearchParams(queryParams)

        navigate(
            `${AppRoute.AdminCustomers}?${new URLSearchParams(
                queryParams
            ).toString()}`
        )
    }

    const handleClearFilters = () => {
        dispatch(clearFilters())
        setSearchParams({})
        dispatch(fetchCustomersWithFilters({}))
        navigate(AppRoute.AdminCustomers)
    }

    return (
        <>
            <h2 className={styles.admin__title}>Фильтры</h2>
            <Filter
                fields={customersFilterFields}
                onFilter={handleFilter}
                defaultValue={filterCustomersOption}
                onClear={handleClearFilters}
            />
        </>
    )
}
