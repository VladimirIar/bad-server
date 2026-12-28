import { Router } from 'express'
import { uploadFile } from '../controllers/upload'
import fileMiddleware from '../middlewares/file'
import { roleGuardMiddleware } from '../middlewares/auth'
import { requireCsrf } from '../middlewares/csrf'
import { Role } from '../models/user'

const uploadRouter = Router()

uploadRouter.post(
    '/',
    roleGuardMiddleware(Role.Admin),
    requireCsrf,
    fileMiddleware.single('file'),
    uploadFile
)

export default uploadRouter
