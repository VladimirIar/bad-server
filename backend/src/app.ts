import { errors } from 'celebrate'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import 'dotenv/config'
import express, { json, urlencoded } from 'express'
import { rateLimit } from 'express-rate-limit'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'path'
import { DB_ADDRESS } from './config'
import errorHandler from './middlewares/error-handler'
import serveStatic from './middlewares/serverStatic'
import routes from './routes'

const { PORT = 3000 } = process.env

const app = express()

app.disable('x-powered-by')

app.set('trust proxy', 1)

app.set('query parser', 'simple')

const allowedOrigins = [
    ...(process.env.COOKIE_SECURE === 'true'
        ? []
        : ['http://localhost:5173', 'http://localhost:18018']),
    ...(process.env.ORIGIN_ALLOW || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
]

app.use(
    helmet({
        strictTransportSecurity:
            process.env.COOKIE_SECURE === 'true' ? undefined : false,
    })
)

app.use(
    cors({
        origin(origin, callback) {
            if (!origin) {
                return callback(null, allowedOrigins[0] || false)
            }

            return callback(
                null,
                allowedOrigins.includes(origin) ? origin : false
            )
        },
        credentials: true,
        methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    })
)

const configuredLimit = Number(process.env.RATE_LIMIT_MAX || 40)

const requestLimit =
    Number.isInteger(configuredLimit) && configuredLimit >= 10
        ? Math.min(configuredLimit, 40)
        : 40

app.use(
    rateLimit({
        windowMs: 60 * 1000,
        limit: requestLimit,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: {
            message: 'Слишком много запросов',
        },
    })
)

app.use(cookieParser())

app.use('/images', serveStatic(path.join(__dirname, 'public/images')))

app.use(
    urlencoded({
        extended: false,
        limit: '32kb',
        parameterLimit: 50,
    })
)

app.use(
    json({
        limit: '32kb',
    })
)

app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
})

app.use(routes)

app.use(errors())
app.use(errorHandler)

const bootstrap = async () => {
    try {
        await mongoose.connect(DB_ADDRESS)

        const server = app.listen(PORT, () => {
            console.log('Server started')
        })

        server.requestTimeout = 30000
        server.headersTimeout = 10000
    } catch {
        console.error('Не удалось запустить сервер')

        process.exitCode = 1
    }
}

bootstrap()
