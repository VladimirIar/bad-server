import express from 'express'

export default function serveStatic(baseDir: string) {
    return express.static(baseDir, {
        dotfiles: 'deny',
        index: false,
        redirect: false,
        fallthrough: true,
        maxAge: '1h',
    })
}
