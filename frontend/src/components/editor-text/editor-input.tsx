import {
    ContentEditableEvent,
    createButton,
    Editor,
    EditorProvider,
    Toolbar,
} from 'react-simple-wysiwyg'
import sanitizeHtml from '../../utils/sanitizeHtml'
import './editor-input.scss'

type EditorInputProps = {
    value: string
    onChange: (value: string) => void
}

export default function EditorInput({ onChange, value }: EditorInputProps) {
    function handleChangeElement(e: ContentEditableEvent) {
        onChange(sanitizeHtml(e.target.value))
    }

    const BtnLinkCustom = createButton(
        'Вставить ссылку',
        '🔗',
        ({ $selection }) => {
            if ($selection?.nodeName === 'A') {
                document.execCommand('unlink')
                return
            }

            const rawUrl = window.prompt('URL', '')

            if (!rawUrl) {
                return
            }

            try {
                const url = new URL(rawUrl)

                if (url.protocol !== 'https:' && url.protocol !== 'http:') {
                    return
                }

                document.execCommand('createLink', false, url.href)
            } catch {
                return
            }
        }
    )

    return (
        <div
            className='customEditor'
            onPaste={(event) => {
                event.preventDefault()

                document.execCommand(
                    'insertText',
                    false,
                    event.clipboardData.getData('text/plain')
                )
            }}
            onDrop={(event) => event.preventDefault()}
        >
            <EditorProvider>
                <Editor
                    value={sanitizeHtml(value)}
                    onChange={handleChangeElement}
                >
                    <Toolbar>
                        <span className='rsw-link-title'>
                            Вставить ссылку <BtnLinkCustom />
                        </span>
                    </Toolbar>
                </Editor>
            </EditorProvider>
        </div>
    )
}
