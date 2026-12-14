import type { Message } from '../../shared';
import { h } from '../shell/dom.util';
import type { NotesTransport } from '../transport';
import { createFileItem } from './file-item.view';
import { formatTime } from './format-time.util';
import { NOTES_STRINGS } from './notes.strings.constant';

/** One entry of the conversation. Every piece of text goes in through `textContent`. */
export function createMessageView(message: Message, transport: NotesTransport): HTMLElement {
  const author =
    message.author === 'user'
      ? NOTES_STRINGS.authorUser
      : message.agent || NOTES_STRINGS.authorAgent;
  const kind = NOTES_STRINGS.kindLabel[message.kind];

  const time = h('time', { class: 'uk-dim' }, [formatTime(message.at)]);
  time.setAttribute('datetime', message.at);

  const head = h('div', { class: 'msg-head' }, [
    h('strong', { class: 'msg-author' }, [author]),
    kind ? h('span', { class: 'msg-kind uk-dim' }, [kind]) : null,
    time,
  ]);

  const attachments = message.attachments?.length
    ? h(
        'ul',
        { class: 'msg-images' },
        message.attachments.map((attachment, index) => {
          const image = h('img', {
            crossorigin: 'anonymous',
            src: transport.attachmentUrl(attachment.file),
            alt: NOTES_STRINGS.imageAlt(index + 1),
            loading: 'lazy',
          });
          return h('li', {}, [image]);
        }),
      )
    : null;

  const files = message.files?.length
    ? h('div', { class: 'msg-files' }, [
        h('span', { class: 'uk-dim' }, [NOTES_STRINGS.filesChanged]),
        h(
          'ul',
          {},
          message.files.map((file) => createFileItem(file)),
        ),
      ])
    : null;

  return h('li', { class: 'msg', 'data-author': message.author, 'data-kind': message.kind }, [
    head,
    message.text ? h('p', { class: 'msg-text' }, [message.text]) : null,
    attachments,
    files,
  ]);
}
