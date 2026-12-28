import { ErrorRequestHandler } from 'express'
import multer from 'multer'
import { Error as MongooseError } from 'mongoose'

const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
        return next(error)
    }

    if (error instanceof multer.MulterError) {
        const statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400

        return res.status(statusCode).json({
            message: 'Недопустимые параметры файла',
        })
    }

    if (
        error instanceof MongooseError.ValidationError ||
        error instanceof MongooseError.CastError
    ) {
        return res.status(400).json({
            message: 'Некорректные данные запроса',
        })
    }

    const requestedStatus = Number(error.statusCode || error.status || 500)

    const statusCode =
        Number.isInteger(requestedStatus) &&
        requestedStatus >= 400 &&
        requestedStatus <= 599
            ? requestedStatus
            : 500

    if (statusCode >= 500) {
        console.error('Ошибка обработки запроса')

        return res.status(statusCode).json({
            message: 'На сервере произошла ошибка',
        })
    }

    return res.status(statusCode).json({
        message:
            statusCode === 413
                ? 'Превышен допустимый размер запроса'
                : error.message || 'Ошибка запроса',
    })
}

export default errorHandler
