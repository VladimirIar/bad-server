import { mkdir, rename } from 'fs/promises'
import { basename, join } from 'path'
import BadRequestError from '../errors/bad-request-error'

export const imagePathPattern = /^\/images\/[a-f0-9-]{36}\.png$/i

async function movingFile(imagePath: string, from: string, to: string) {
    if (!imagePathPattern.test(imagePath)) {
        throw new BadRequestError('Недопустимое имя файла')
    }

    const fileName = basename(imagePath)

    await mkdir(to, {
        recursive: true,
    })

    try {
        await rename(join(from, fileName), join(to, fileName))
    } catch {
        throw new BadRequestError('Ошибка при сохранении файла')
    }
}

export default movingFile
