import { NextFunction, Request, Response } from 'express'
import { QueryFilter, Error as MongooseError, Types } from 'mongoose'
import BadRequestError from '../errors/bad-request-error'
import NotFoundError from '../errors/not-found-error'
import Order, { IOrder } from '../models/order'
import Product, { IProduct } from '../models/product'
import escapeRegExp from '../utils/escapeRegExp'

const parseOrderNumber = (value: string): number => {
    const orderNumber = Number(value)

    if (
        !/^\d{1,16}$/.test(value) ||
        !Number.isSafeInteger(orderNumber) ||
        orderNumber <= 0
    ) {
        throw new BadRequestError('Передан невалидный номер заказа')
    }

    return orderNumber
}

export const getOrders = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {
            page = 1,
            limit = 10,
            sortField = 'createdAt',
            sortOrder = 'desc',
            status,
            totalAmountFrom,
            totalAmountTo,
            orderDateFrom,
            orderDateTo,
            search,
        } = req.query

        const filters: QueryFilter<IOrder> = {}

        if (typeof status === 'string' && status) {
            filters.status = status
        }

        if (totalAmountFrom !== undefined || totalAmountTo !== undefined) {
            const range: { $gte?: number; $lte?: number } = {}

            if (totalAmountFrom !== undefined) {
                range.$gte = Number(totalAmountFrom)
            }

            if (totalAmountTo !== undefined) {
                range.$lte = Number(totalAmountTo)
            }

            filters.totalAmount = range
        }

        if (orderDateFrom || orderDateTo) {
            const range: { $gte?: Date; $lte?: Date } = {}

            if (orderDateFrom) {
                range.$gte = new Date(String(orderDateFrom))
            }

            if (orderDateTo) {
                const endOfDay = new Date(String(orderDateTo))
                endOfDay.setHours(23, 59, 59, 999)
                range.$lte = endOfDay
            }

            filters.createdAt = range
        }

        if (typeof search === 'string' && search) {
            const searchRegex = new RegExp(escapeRegExp(search), 'i')

            const productIds = await Product.find({
                title: searchRegex,
            }).distinct('_id')

            filters.$or = [
                {
                    products: { $in: productIds },
                },
            ]

            const searchNumber = Number(search)

            if (Number.isSafeInteger(searchNumber)) {
                filters.$or.push({
                    orderNumber: searchNumber,
                })
            }
        }

        const currentPage = Number(page)
        const pageSize = Math.min(Number(limit), 10)
        const sort: Record<string, 1 | -1> = {
            [String(sortField)]: sortOrder === 'desc' ? -1 : 1,
        }

        const [orders, totalOrders] = await Promise.all([
            Order.find(filters)
                .sort(sort)
                .skip((currentPage - 1) * pageSize)
                .limit(pageSize)
                .populate([
                    {
                        path: 'customer',
                        select: '-password -tokens',
                    },
                    'products',
                ])
                .maxTimeMS(5000),

            Order.countDocuments(filters).maxTimeMS(5000),
        ])

        return res.status(200).json({
            orders,
            pagination: {
                totalOrders,
                totalPages: Math.ceil(totalOrders / pageSize),
                currentPage,
                pageSize,
            },
        })
    } catch (error) {
        return next(error)
    }
}

export const getOrdersCurrentUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = res.locals.user._id
        const { search, page = 1, limit = 5 } = req.query

        const filters: QueryFilter<IOrder> = {
            customer: userId,
        }

        if (typeof search === 'string' && search) {
            const searchRegex = new RegExp(escapeRegExp(search), 'i')

            const productIds = await Product.find({
                title: searchRegex,
            }).distinct('_id')

            filters.$or = [
                {
                    products: { $in: productIds },
                },
            ]

            const searchNumber = Number(search)

            if (Number.isSafeInteger(searchNumber)) {
                filters.$or.push({
                    orderNumber: searchNumber,
                })
            }
        }

        const currentPage = Number(page)
        const pageSize = Math.min(Number(limit), 10)

        const [orders, totalOrders] = await Promise.all([
            Order.find(filters)
                .sort({ createdAt: -1 })
                .skip((currentPage - 1) * pageSize)
                .limit(pageSize)
                .populate([
                    {
                        path: 'customer',
                        select: '-password -tokens',
                    },
                    'products',
                ])
                .maxTimeMS(5000),

            Order.countDocuments(filters).maxTimeMS(5000),
        ])

        return res.send({
            orders,
            pagination: {
                totalOrders,
                totalPages: Math.ceil(totalOrders / pageSize),
                currentPage,
                pageSize,
            },
        })
    } catch (error) {
        return next(error)
    }
}

export const getOrderByNumber = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const order = await Order.findOne({
            orderNumber: parseOrderNumber(req.params.orderNumber),
        })
            .populate(['customer', 'products'])
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )

        return res.status(200).json(order)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }

        return next(error)
    }
}

export const getOrderCurrentUserByNumber = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const userId = res.locals.user._id

    try {
        const order = await Order.findOne({
            orderNumber: parseOrderNumber(req.params.orderNumber),
        })
            .populate(['customer', 'products'])
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )

        if (!order.customer._id.equals(userId)) {
            return next(
                new NotFoundError('Заказ по заданному id отсутствует в базе')
            )
        }

        return res.status(200).json(order)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }

        return next(error)
    }
}

export const createOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const basket: IProduct[] = []
        const userId = res.locals.user._id

        const { address, payment, phone, total, email, items, comment } =
            req.body

        const products = await Product.find<IProduct>({
            _id: { $in: items },
        }).maxTimeMS(5000)

        items.forEach((id: Types.ObjectId) => {
            const product = products.find((p) => p._id.equals(id))

            if (!product) {
                throw new BadRequestError(`Товар с id ${id} не найден`)
            }

            if (product.price === null) {
                throw new BadRequestError(`Товар с id ${id} не продается`)
            }

            return basket.push(product)
        })

        const totalBasket = basket.reduce((a, c) => a + c.price, 0)

        if (totalBasket !== total) {
            return next(new BadRequestError('Неверная сумма заказа'))
        }

        const newOrder = new Order({
            totalAmount: total,
            products: items,
            payment,
            phone,
            email,
            comment,
            customer: userId,
            deliveryAddress: address,
        })

        const populateOrder = await newOrder.populate(['customer', 'products'])

        await populateOrder.save()

        return res.status(200).json(populateOrder)
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError(error.message))
        }

        return next(error)
    }
}

export const updateOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { status } = req.body

        const updatedOrder = await Order.findOneAndUpdate(
            {
                orderNumber: parseOrderNumber(req.params.orderNumber),
            },
            { status },
            { new: true, runValidators: true }
        )
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )
            .populate(['customer', 'products'])

        return res.status(200).json(updatedOrder)
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError(error.message))
        }

        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }

        return next(error)
    }
}

export const deleteOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedOrder = await Order.findByIdAndDelete(req.params.id)
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )
            .populate(['customer', 'products'])

        return res.status(200).json(deletedOrder)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }

        return next(error)
    }
}
