import crypto from 'crypto'
import { mkdir, writeFile } from 'fs/promises'
import path from 'path'
import { NextFunction, Request, Response } from 'express'
import sharp from 'sharp'
import BadRequestError from '../errors/bad-request-error'

export const uploadFile = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (!req.file) {
        return next(new BadRequestError('Файл не загружен'))
    }

    if (req.file.size <= 2 * 1024) {
        return next(new BadRequestError('Размер файла должен быть больше 2 КБ'))
    }

    let imageBuffer: Buffer

    try {
        const image = sharp(req.file.buffer, {
            limitInputPixels: 16000000,
        })

        const metadata = await image.metadata()

        if (
            !metadata.format ||
            !['png', 'jpeg', 'gif'].includes(metadata.format)
        ) {
            throw new BadRequestError('Недопустимый формат изображения')
        }

        imageBuffer = await image
            .rotate()
            .resize({
                width: 1600,
                height: 1600,
                fit: 'inside',
                withoutEnlargement: true,
            })
            .png()
            .toBuffer()
    } catch {
        return next(
            new BadRequestError('Файл не является допустимым изображением')
        )
    }

    try {
        const fileName = `${crypto.randomUUID()}.png`

        const destination = path.join(__dirname, '../public/temp')

        await mkdir(destination, {
            recursive: true,
        })

        await writeFile(
            path.join(destination, fileName),
            new Uint8Array(imageBuffer),
            { flag: 'wx' }
        )

        return res.status(201).json({
            fileName: `/images/${fileName}`,
            originalName: path.win32
                .basename(req.file.originalname)
                .slice(0, 255),
        })
    } catch (error) {
        return next(error)
    }
}
