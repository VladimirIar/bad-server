import DOMPurify from 'dompurify'

export default function sanitizeHtml(value: string): string {
    return DOMPurify.sanitize(value, {
        ALLOWED_TAGS: [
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
        ALLOWED_ATTR: ['href', 'title'],
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false,
    })
}
