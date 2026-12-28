import crypto from 'crypto'
import { CookieOptions } from 'express'
import ms from 'ms'

export const { PORT = '3000' } = process.env

export const { DB_ADDRESS = 'mongodb://127.0.0.1:27017/weblarek' } = process.env

function getSecret(name: string): string {
    const secret = process.env[name]

    if (secret && secret.length >= 32) {
        return secret
    }

    if (process.env.NODE_ENV === 'production') {
        throw new Error(`Не задан безопасный секрет ${name}`)
    }

    return crypto.randomBytes(32).toString('hex')
}

const accessExpiry = ms(process.env.AUTH_ACCESS_TOKEN_EXPIRY || '10m')

const refreshExpiry = ms(process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d')

export const JWT_SECRET = getSecret('JWT_SECRET')

export const ACCESS_TOKEN = {
    secret: getSecret('AUTH_ACCESS_TOKEN_SECRET'),
    expiry: Math.floor(accessExpiry / 1000),
}

export const REFRESH_TOKEN = {
    secret: getSecret('AUTH_REFRESH_TOKEN_SECRET'),
    expiry: Math.floor(refreshExpiry / 1000),
    cookie: {
        name: 'refreshToken',
        options: {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.COOKIE_SECURE === 'true',
            maxAge: refreshExpiry,
            path: '/',
        } as CookieOptions,
    },
}

export const CSRF_SECRET = getSecret('CSRF_SECRET')
