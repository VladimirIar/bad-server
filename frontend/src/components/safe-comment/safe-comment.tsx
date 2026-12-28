import sanitizeHtml from '../../utils/sanitizeHtml'

type SafeCommentProps = {
    value: string
}

export default function SafeComment({ value }: SafeCommentProps) {
    return (
        <div
            dangerouslySetInnerHTML={{
                __html: sanitizeHtml(value),
            }}
        />
    )
}
