import type { Message, Note } from '../../shared';
import { h } from '../shell/dom.util';
import { anchorSummary } from './anchor-summary.util';
import { createFileItem } from './file-item.view';
import { NOTES_STRINGS } from './notes.strings.constant';
import { createStatusBadge } from './status-badge.view';

export interface RowOptions {
  /** The note belongs to the page being shown. */
  onThisPage: boolean;
  /** On this page, but its element cannot be found. */
  missing: boolean;
  onOpen(): void;
}

/** The last thing the agent said: the report of a finished note. */
function lastAgentMessage(note: Note): Message | undefined {
  return [...note.thread].reverse().find((message) => message.author === 'agent');
}

/**
 * One line of the list: number, status, the beginning of the remark, where it points and on which
 * page. History rows also carry the agent's answer and the files it changed.
 */
export function createNoteRow(note: Note, options: RowOptions, showAnswer: boolean): HTMLElement {
  const summary = anchorSummary(note.anchor);
  const text = note.thread[0]?.text ?? '';

  const main = h('button', { class: 'row', type: 'button' }, [
    h('span', { class: 'row-id uk-mono' }, [`#${note.id}`]),
    h('span', { class: 'row-body' }, [
      h('span', { class: 'row-text' }, [text]),
      h('span', { class: 'row-meta' }, [
        createStatusBadge(note.status),
        h('span', { class: 'row-anchor uk-mono uk-dim' }, [summary.name]),
        options.onThisPage
          ? null
          : h('span', { class: 'row-page uk-mono uk-dim' }, [note.page.path]),
      ]),
      options.onThisPage && options.missing
        ? h('span', { class: 'row-missing' }, [NOTES_STRINGS.elementMissing])
        : null,
    ]),
  ]);
  main.addEventListener('click', options.onOpen);

  const answer = showAnswer ? lastAgentMessage(note) : undefined;
  const answerBlock = answer
    ? h('div', { class: 'row-answer' }, [
        h('span', { class: 'uk-dim' }, [
          `${NOTES_STRINGS.agentAnswer}: ${answer.agent ?? ''}`.trimEnd(),
        ]),
        answer.text ? h('p', { class: 'row-answer-text' }, [answer.text]) : null,
        answer.files?.length
          ? h(
              'ul',
              { class: 'row-files' },
              answer.files.map((file) => createFileItem(file)),
            )
          : null,
      ])
    : null;

  return h('li', { class: 'row-item', 'data-status': note.status }, [main, answerBlock]);
}
