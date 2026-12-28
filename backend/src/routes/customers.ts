import { Router } from 'express'
import {
    deleteCustomer,
    getCustomerById,
    getCustomers,
    updateCustomer,
} from '../controllers/customers'
import { roleGuardMiddleware } from '../middlewares/auth'
import { requireCsrf } from '../middlewares/csrf'
import {
    validateCustomersQuery,
    validateId,
    validateUserUpdate,
} from '../middlewares/validations'
import { Role } from '../models/user'

const customerRouter = Router()

customerRouter.use(roleGuardMiddleware(Role.Admin))

customerRouter.get('/', validateCustomersQuery, getCustomers)

customerRouter.get('/:id', validateId, getCustomerById)

customerRouter.patch(
    '/:id',
    requireCsrf,
    validateId,
    validateUserUpdate,
    updateCustomer
)

customerRouter.delete('/:id', requireCsrf, validateId, deleteCustomer)

export default customerRouter
