import { NextFunction, Request, Response } from 'express'
import { Error as MongooseError } from 'mongoose'
import { join } from 'path'
import BadRequestError from '../errors/bad-request-error'
import ConflictError from '../errors/conflict-error'
import NotFoundError from '../errors/not-found-error'
import Product from '../models/product'
import movingFile from '../utils/movingFile'
import removeImage from '../utils/removeImage'

const temporaryDirectory = join(__dirname, '../public/temp')

const imagesDirectory = join(__dirname, '../public/images')

const CACHE_TTL = 30 * 1000
const CACHE_SIZE = 100

type ProductListResponse = {
    items: unknown[]
    pagination: {
        totalProducts: number
        totalPages: number
        currentPage: number
        pageSize: number
    }
}

const cache = new Map<
    string,
    {
        data: ProductListResponse
        expiresAt: number
    }
>()

function clearProductsCache() {
    cache.clear()
}

const getProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { page = 1, limit = 5 } = req.query

        const currentPage = Number(page)
        const pageSize = Math.min(Number(limit), 100)

        const cacheKey = `${currentPage}:${pageSize}`
        const cached = cache.get(cacheKey)

        res.setHeader('Cache-Control', 'no-cache')

        if (cached && cached.expiresAt > Date.now()) {
            return res.json(cached.data)
        }

        cache.delete(cacheKey)

        const [products, totalProducts] = await Promise.all([
            Product.find()
                .sort({ _id: 1 })
                .skip((currentPage - 1) * pageSize)
                .limit(pageSize)
                .lean()
                .maxTimeMS(5000),

            Product.countDocuments().maxTimeMS(5000),
        ])

        const data: ProductListResponse = {
            items: products,
            pagination: {
                totalProducts,
                totalPages: Math.ceil(totalProducts / pageSize),
                currentPage,
                pageSize,
            },
        }

        if (cache.size >= CACHE_SIZE) {
            const oldestKey = cache.keys().next().value

            if (oldestKey !== undefined) {
                cache.delete(oldestKey)
            }
        }

        cache.set(cacheKey, {
            data,
            expiresAt: Date.now() + CACHE_TTL,
        })

        return res.json(data)
    } catch (error) {
        return next(error)
    }
}

const createProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    let movedFile: string | undefined

    try {
        const { description, category, price, title, image } = req.body

        if (image) {
            await movingFile(
                image.fileName,
                temporaryDirectory,
                imagesDirectory
            )

            movedFile = image.fileName
        }

        const product = await Product.create({
            description,
            image,
            category,
            price,
            title,
        })

        clearProductsCache()

        return res.status(201).json(product)
    } catch (error) {
        if (movedFile) {
            await removeImage(movedFile)
        }

        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError('Некорректные данные товара'))
        }

        if (error instanceof Error && error.message.includes('E11000')) {
            return next(
                new ConflictError('Товар с таким заголовком уже существует')
            )
        }

        return next(error)
    }
}

const updateProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    let movedFile: string | undefined

    try {
        const { productId } = req.params

        const { title, description, category, price, image } = req.body

        const previousProduct = await Product.findById(productId).orFail(
            () => new NotFoundError('Нет товара по заданному id')
        )

        if (image) {
            await movingFile(
                image.fileName,
                temporaryDirectory,
                imagesDirectory
            )

            movedFile = image.fileName
        }

        const product = await Product.findByIdAndUpdate(
            productId,
            {
                $set: {
                    ...(title !== undefined ? { title } : {}),
                    ...(description !== undefined ? { description } : {}),
                    ...(category !== undefined ? { category } : {}),
                    ...(price !== undefined ? { price } : {}),
                    ...(image !== undefined ? { image } : {}),
                },
            },
            {
                new: true,
                runValidators: true,
            }
        ).orFail(() => new NotFoundError('Нет товара по заданному id'))

        clearProductsCache()

        if (image && previousProduct.image.fileName !== image.fileName) {
            await removeImage(previousProduct.image.fileName)
        }

        return res.json(product)
    } catch (error) {
        if (movedFile) {
            await removeImage(movedFile)
        }

        if (
            error instanceof MongooseError.ValidationError ||
            error instanceof MongooseError.CastError
        ) {
            return next(new BadRequestError('Некорректные данные товара'))
        }

        if (error instanceof Error && error.message.includes('E11000')) {
            return next(
                new ConflictError('Товар с таким заголовком уже существует')
            )
        }

        return next(error)
    }
}

const deleteProduct = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { productId } = req.params

        const product = await Product.findByIdAndDelete(productId).orFail(
            () => new NotFoundError('Нет товара по заданному id')
        )

        clearProductsCache()

        await removeImage(product.image.fileName)

        return res.json(product)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID товара'))
        }

        return next(error)
    }
}

export { createProduct, deleteProduct, getProducts, updateProduct }
