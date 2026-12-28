import multer from 'multer'
import BadRequestError from '../errors/bad-request-error'

const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif']

export default multer({
    storage: multer.memoryStorage(),

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 0,
        parts: 1,
        fieldNameSize: 100,
    },

    fileFilter: (_req, file, cb) => {
        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new BadRequestError('Недопустимый формат изображения'))
        }

        return cb(null, true)
    },
})
