import { Joi, celebrate } from 'celebrate'
import sanitizeComment from '../utils/sanitizeHtml'

export const phoneRegExp = /^\+?[0-9][0-9 ()-]{4,29}[0-9]$/

export enum PaymentType {
    Card = 'card',
    Online = 'online',
}

const objectId = Joi.string().hex().length(24)

const email = Joi.string().trim().email().max(254)

const phone = Joi.string().max(32).pattern(phoneRegExp)

const password = Joi.string()
    .min(6)
    .max(72)
    .custom((value: string, helpers) => {
        if (Buffer.byteLength(value, 'utf8') > 72) {
            return helpers.error('string.max', {
                limit: 72,
            })
        }

        return value
    })

const name = Joi.string().trim().min(2).max(30)

const uploadedImage = Joi.object({
    fileName: Joi.string()
        .pattern(/^\/images\/[a-f0-9-]{36}\.png$/i)
        .required(),
    originalName: Joi.string().max(255).required(),
}).unknown(false)

const productFields = {
    title: Joi.string().trim().min(2).max(30),
    image: uploadedImage,
    category: Joi.string().trim().min(1).max(50),
    description: Joi.string().max(2000),
    price: Joi.number().min(0).max(100000000).allow(null),
}

export const validateOrderBody = celebrate({
    body: Joi.object({
        items: Joi.array()
            .items(objectId.required())
            .min(1)
            .max(100)
            .unique()
            .required(),

        payment: Joi.string()
            .valid(...Object.values(PaymentType))
            .required(),

        email: email.required(),

        phone: phone.required(),

        address: Joi.string().trim().min(1).max(300).required(),

        total: Joi.number().min(0).max(100000000).required(),

        comment: Joi.string()
            .max(2000)
            .allow('')
            .custom((value: string) => sanitizeComment(value))
            .optional(),
    }).unknown(false),
})

export const validateProductBody = celebrate({
    body: Joi.object({
        ...productFields,
        title: productFields.title.required(),
        image: productFields.image.required(),
        category: productFields.category.required(),
        description: productFields.description.required(),
        price: productFields.price.required(),
    }).unknown(false),
})

export const validateProductUpdateBody = celebrate({
    body: Joi.object(productFields).min(1).unknown(false),
})

export const validateObjId = celebrate({
    params: Joi.object({
        productId: objectId.required(),
    }).unknown(false),
})

export const validateId = celebrate({
    params: Joi.object({
        id: objectId.required(),
    }).unknown(false),
})

export const validateOrderNumber = celebrate({
    params: Joi.object({
        orderNumber: Joi.string()
            .pattern(/^[1-9][0-9]{0,9}$/)
            .required(),
    }).unknown(false),
})

export const validateUserBody = celebrate({
    body: Joi.object({
        name: name.optional(),
        email: email.required(),
        password: password.required(),
    }).unknown(false),
})

export const validateAuthentication = celebrate({
    body: Joi.object({
        email: email.required(),
        password: password.required(),
    }).unknown(false),
})

export const validateUserUpdate = celebrate({
    body: Joi.object({
        name: name.optional(),
        email: email.optional(),
        phone: phone.optional(),
    })
        .min(1)
        .unknown(false),
})

const pagination = {
    page: Joi.number().integer().min(1).max(1000).default(1),

    limit: Joi.number().integer().min(1).max(100),
}

const search = Joi.string().max(100).allow('')

const optionalNumber = Joi.number().min(0).max(100000000).empty('')

const optionalDate = Joi.string().isoDate().empty('')

const sortOrder = Joi.string().valid('asc', 'desc').default('desc')

const orderStatus = Joi.string().valid(
    'cancelled',
    'completed',
    'new',
    'delivering'
)

export const validateProductQuery = celebrate({
    query: Joi.object({
        ...pagination,
    }).unknown(false),
})

export const validateMyOrdersQuery = celebrate({
    query: Joi.object({
        ...pagination,
        search,
    }).unknown(false),
})

export const validateOrdersQuery = celebrate({
    query: Joi.object({
        ...pagination,
        search,
        status: orderStatus.allow(''),
        sortField: Joi.string().valid(
            'createdAt',
            'orderNumber',
            'totalAmount',
            'status'
        ),
        sortOrder,
        totalAmountFrom: optionalNumber,
        totalAmountTo: optionalNumber,
        orderDateFrom: optionalDate,
        orderDateTo: optionalDate,
    }).unknown(false),
})

export const validateCustomersQuery = celebrate({
    query: Joi.object({
        ...pagination,
        search,
        sortField: Joi.string().valid(
            'createdAt',
            'lastOrderDate',
            'totalAmount',
            'orderCount',
            'name',
            'email'
        ),
        sortOrder,
        registrationDateFrom: optionalDate,
        registrationDateTo: optionalDate,
        lastOrderDateFrom: optionalDate,
        lastOrderDateTo: optionalDate,
        totalAmountFrom: optionalNumber,
        totalAmountTo: optionalNumber,
        orderCountFrom: optionalNumber.integer(),
        orderCountTo: optionalNumber.integer(),
    }).unknown(false),
})

export const validateOrderUpdate = celebrate({
    body: Joi.object({
        status: orderStatus.required(),
    }).unknown(false),
})
