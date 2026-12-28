import { unlink } from 'fs/promises'
import { basename, join } from 'path'
import { imagePathPattern } from './movingFile'

export default async function removeImage(imagePath: string): Promise<void> {
    if (!imagePathPattern.test(imagePath)) {
        return
    }

    const filePath = join(__dirname, '../public/images', basename(imagePath))

    try {
        await unlink(filePath)
    } catch (error) {
        if (
            error instanceof Error &&
            'code' in error &&
            error.code === 'ENOENT'
        ) {
            return
        }

        console.error('Не удалось удалить изображение')
    }
}
