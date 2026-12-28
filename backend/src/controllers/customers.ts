import { NextFunction, Request, Response } from 'express'
import { QueryFilter } from 'mongoose'
import NotFoundError from '../errors/not-found-error'
import Order from '../models/order'
import User, { IUser } from '../models/user'
import escapeRegExp from '../utils/escapeRegExp'

export const getCustomers = async (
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
            registrationDateFrom,
            registrationDateTo,
            lastOrderDateFrom,
            lastOrderDateTo,
            totalAmountFrom,
            totalAmountTo,
            orderCountFrom,
            orderCountTo,
            search,
        } = req.query
        const pageSize = Math.min(Number(limit), 10)
        const filters: QueryFilter<Partial<IUser>> = {}

        if (registrationDateFrom) {
            filters.createdAt = {
                ...filters.createdAt,
                $gte: new Date(registrationDateFrom as string),
            }
        }

        if (registrationDateTo) {
            const endOfDay = new Date(registrationDateTo as string)
            endOfDay.setHours(23, 59, 59, 999)
            filters.createdAt = {
                ...filters.createdAt,
                $lte: endOfDay,
            }
        }

        if (registrationDateFrom || registrationDateTo) {
            const range: { $gte?: Date; $lte?: Date } = {}

            if (registrationDateFrom) {
                range.$gte = new Date(registrationDateFrom as string)
            }

            if (registrationDateTo) {
                const endOfDay = new Date(registrationDateTo as string)
                endOfDay.setHours(23, 59, 59, 999)
                range.$lte = endOfDay
            }

            filters.createdAt = range
        }

        if (lastOrderDateFrom || lastOrderDateTo) {
            const range: { $gte?: Date; $lte?: Date } = {}

            if (lastOrderDateFrom) {
                range.$gte = new Date(lastOrderDateFrom as string)
            }

            if (lastOrderDateTo) {
                const endOfDay = new Date(lastOrderDateTo as string)
                endOfDay.setHours(23, 59, 59, 999)
                range.$lte = endOfDay
            }

            filters.lastOrderDate = range
        }

        if (totalAmountFrom || totalAmountTo) {
            const range: { $gte?: number; $lte?: number } = {}

            if (totalAmountFrom) {
                range.$gte = Number(totalAmountFrom)
            }

            if (totalAmountTo) {
                range.$lte = Number(totalAmountTo)
            }

            filters.totalAmount = range
        }

        if (orderCountFrom || orderCountTo) {
            const range: { $gte?: number; $lte?: number } = {}

            if (orderCountFrom) {
                range.$gte = Number(orderCountFrom)
            }

            if (orderCountTo) {
                range.$lte = Number(orderCountTo)
            }

            filters.orderCount = range
        }

        if (search) {
            const searchRegex = new RegExp(escapeRegExp(String(search)), 'i')
            const orders = await Order.find(
                {
                    $or: [{ deliveryAddress: searchRegex }],
                },
                '_id'
            )

            const orderIds = orders.map((order) => order._id)

            filters.$or = [
                { name: searchRegex },
                { lastOrder: { $in: orderIds } },
            ]
        }

        const sort: Record<string, 1 | -1> = {}
        if (sortField && sortOrder) {
            sort[sortField as string] = sortOrder === 'desc' ? -1 : 1
        }

        const options = {
            sort,
            skip: (Number(page) - 1) * pageSize,
            limit: pageSize,
        }

        const users = await User.find(filters, null, options).populate([
            'orders',
            {
                path: 'lastOrder',
                populate: {
                    path: 'products',
                },
            },
            {
                path: 'lastOrder',
                populate: {
                    path: 'customer',
                },
            },
        ])

        const totalUsers = await User.countDocuments(filters)
        const totalPages = Math.ceil(totalUsers / pageSize)

        res.status(200).json({
            customers: users,
            pagination: {
                totalUsers,
                totalPages,
                currentPage: Number(page),
                pageSize,
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getCustomerById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await User.findById(req.params.id)
            .populate([
                'orders',
                {
                    path: 'lastOrder',
                    populate: { path: 'products' },
                },
            ])
            .orFail(() => new NotFoundError('Пользователь не найден'))
        res.status(200).json(user)
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Patch /customers/:id
export const updateCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, email, phone } = req.body

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            {
                $set: {
                    ...(name !== undefined ? { name } : {}),
                    ...(email !== undefined ? { email } : {}),
                    ...(phone !== undefined ? { phone } : {}),
                },
            },
            {
                new: true,
                runValidators: true,
            }
        )
            .orFail(
                () =>
                    new NotFoundError(
                        'Пользователь по заданному id отсутствует в базе'
                    )
            )
            .populate(['orders', 'lastOrder'])
        res.status(200).json(updatedUser)
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Delete /customers/:id
export const deleteCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id).orFail(
            () =>
                new NotFoundError(
                    'Пользователь по заданному id отсутствует в базе'
                )
        )
        res.status(200).json(deletedUser)
    } catch (error) {
        next(error)
    }
}
