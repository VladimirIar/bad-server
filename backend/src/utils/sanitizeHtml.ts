import sanitizeHtml from 'sanitize-html'

export default function sanitizeComment(value: string): string {
    return sanitizeHtml(value, {
        allowedTags: [
            'p',
            'br',
            'div',
            'b',
            'strong',
            'i',
            'em',
            'u',
            'a',
            'ul',
            'ol',
            'li',
        ],
        allowedAttributes: {
            a: ['href', 'title'],
        },
        allowedSchemes: ['http', 'https'],
        allowProtocolRelative: false,
    })
}
