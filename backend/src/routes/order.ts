import { Router } from 'express'
import {
    createOrder,
    deleteOrder,
    getOrderByNumber,
    getOrderCurrentUserByNumber,
    getOrders,
    getOrdersCurrentUser,
    updateOrder,
} from '../controllers/order'
import { roleGuardMiddleware } from '../middlewares/auth'
import { requireCsrf } from '../middlewares/csrf'
import {
    validateOrderBody,
    validateOrdersQuery,
    validateMyOrdersQuery,
    validateOrderNumber,
    validateOrderUpdate,
    validateId,
} from '../middlewares/validations'
import { Role } from '../models/user'

const orderRouter = Router()

orderRouter.post('/', requireCsrf, validateOrderBody, createOrder)

orderRouter.get(
    '/all',
    roleGuardMiddleware(Role.Admin),
    validateOrdersQuery,
    getOrders
)

orderRouter.get('/all/me', validateMyOrdersQuery, getOrdersCurrentUser)

orderRouter.get(
    '/:orderNumber',
    roleGuardMiddleware(Role.Admin),
    validateOrderNumber,
    getOrderByNumber
)

orderRouter.get(
    '/me/:orderNumber',
    validateOrderNumber,
    getOrderCurrentUserByNumber
)

orderRouter.patch(
    '/:orderNumber',
    roleGuardMiddleware(Role.Admin),
    requireCsrf,
    validateOrderNumber,
    validateOrderUpdate,
    updateOrder
)

orderRouter.delete(
    '/:id',
    roleGuardMiddleware(Role.Admin),
    requireCsrf,
    validateId,
    deleteOrder
)

export default orderRouter
