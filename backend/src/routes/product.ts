import { Router } from 'express'
import {
    createProduct,
    deleteProduct,
    getProducts,
    updateProduct,
} from '../controllers/products'
import auth, { roleGuardMiddleware } from '../middlewares/auth'
import { requireCsrf } from '../middlewares/csrf'
import {
    validateObjId,
    validateProductBody,
    validateProductUpdateBody,
    validateProductQuery,
} from '../middlewares/validations'
import { Role } from '../models/user'

const productRouter = Router()

productRouter.get('/', validateProductQuery, getProducts)

productRouter.post(
    '/',
    auth,
    roleGuardMiddleware(Role.Admin),
    requireCsrf,
    validateProductBody,
    createProduct
)

productRouter.delete(
    '/:productId',
    auth,
    roleGuardMiddleware(Role.Admin),
    requireCsrf,
    validateObjId,
    deleteProduct
)

productRouter.patch(
    '/:productId',
    auth,
    roleGuardMiddleware(Role.Admin),
    requireCsrf,
    validateObjId,
    validateProductUpdateBody,
    updateProduct
)

export default productRouter
