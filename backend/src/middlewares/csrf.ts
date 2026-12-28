import crypto from 'crypto'
import { NextFunction, Request, Response } from 'express'
import { CSRF_SECRET, REFRESH_TOKEN } from '../config'
import ForbiddenError from '../errors/forbidden-error'

const secure = process.env.COOKIE_SECURE === 'true'

const SESSION_COOKIE = secure ? '__Host-csrfSession' : 'csrfSession'

const hexPattern = /^[a-f0-9]{64}$/

function createToken(session: string, refreshToken: string): string {
    return crypto
        .createHmac('sha256', CSRF_SECRET)
        .update(JSON.stringify([session, refreshToken]))
        .digest('hex')
}

function getRefreshToken(req: Request): string {
    const token = req.cookies[REFRESH_TOKEN.cookie.name]

    return typeof token === 'string' ? token : ''
}

export function getCsrfToken(req: Request, res: Response) {
    let session = req.cookies[SESSION_COOKIE]

    if (typeof session !== 'string' || !hexPattern.test(session)) {
        session = crypto.randomBytes(32).toString('hex')

        res.cookie(SESSION_COOKIE, session, {
            httpOnly: true,
            secure,
            sameSite: 'strict',
            path: '/',
            maxAge: REFRESH_TOKEN.cookie.options.maxAge,
        })
    }

    res.setHeader('Cache-Control', 'no-store')

    return res.json({
        csrfToken: createToken(session, getRefreshToken(req)),
    })
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
    const session = req.cookies[SESSION_COOKIE]
    const token = req.header('X-CSRF-Token')

    if (
        typeof session !== 'string' ||
        !hexPattern.test(session) ||
        typeof token !== 'string' ||
        !hexPattern.test(token)
    ) {
        return next(new ForbiddenError('Не валидный CSRF-токен'))
    }

    const expectedToken = createToken(session, getRefreshToken(req))

    const valid = crypto.timingSafeEqual(
        new Uint8Array(Buffer.from(token, 'hex')),
        new Uint8Array(Buffer.from(expectedToken, 'hex'))
    )

    if (!valid) {
        return next(new ForbiddenError('Не валидный CSRF-токен'))
    }

    return next()
}
