import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import {
    getCurrentUser,
    getCurrentUserRoles,
    login,
    logout,
    refreshAccessToken,
    register,
    updateCurrentUser,
} from '../controllers/auth'
import auth from '../middlewares/auth'
import { getCsrfToken, requireCsrf } from '../middlewares/csrf'
import {
    validateAuthentication,
    validateUserBody,
    validateUserUpdate,
} from '../middlewares/validations'

const authRouter = Router()

const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        message: 'Слишком много попыток авторизации',
    },
})

authRouter.get('/csrf-token', getCsrfToken)

authRouter.get('/user', auth, getCurrentUser)

authRouter.get('/user/roles', auth, getCurrentUserRoles)

authRouter.patch(
    '/me',
    auth,
    requireCsrf,
    validateUserUpdate,
    updateCurrentUser
)

authRouter.post(
    '/login',
    authLimiter,
    requireCsrf,
    validateAuthentication,
    login
)

authRouter.post(
    '/register',
    authLimiter,
    requireCsrf,
    validateUserBody,
    register
)

authRouter.post('/token', requireCsrf, refreshAccessToken)

authRouter.post('/logout', requireCsrf, logout)

export default authRouter
