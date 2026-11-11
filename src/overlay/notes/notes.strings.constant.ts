import type { NoteStatus } from '../../shared';

const STATUS_LABELS: Readonly<Record<NoteStatus, string>> = {
  open: 'Новое',
  in_progress: 'В работе',
  question: 'Вопрос агента',
  review: 'На проверке',
  done: 'Выполнено',
  dismissed: 'Удалено',
};

export const NOTES_STRINGS = {
  status: STATUS_LABELS,

  // --- comment window ---
  commentDialog: 'Новое замечание',
  commentField: 'Текст замечания',
  commentPlaceholder: 'Что не так с этим элементом?',
  anchorChip: 'Элемент замечания',

  // --- composer ---
  send: 'Отправить',
  sending: 'Отправка…',
  cancel: 'Отмена',
  save: 'Сохранить',
  textRequired: 'Напишите текст',
  imageAlt: (n: number) => `Вставленная картинка ${n}`,
  imageRemove: (n: number) => `Убрать картинку ${n}`,
  imageTray: 'Вложенные картинки',
  imageType: 'Подходят PNG, JPEG, WebP и GIF',
  imageTooLarge: (megabytes: number) => `Картинка больше ${megabytes} МБ`,
  imageTooMany: (max: number) => `Не больше ${max} картинок`,
  imageFailed: 'Не удалось прочитать картинку',

  // --- errors ---
  errors: {
    network: 'Нет связи с сервером. Введённое сохранено, можно повторить.',
    invalid_transition: 'Статус замечания уже изменился, действие недоступно.',
    not_found: 'Замечание не найдено: возможно, его удалили.',
    too_large: 'Слишком большой запрос: уменьшите текст или картинки.',
    unsupported_media: 'Этот тип файла не поддерживается.',
    bad_request: 'Сервер не принял запрос. Проверьте текст.',
    forbidden: 'Сервер отклонил запрос.',
    internal: 'Не удалось выполнить действие. Попробуйте ещё раз.',
    generic: 'Не удалось выполнить действие. Попробуйте ещё раз.',
  },

  // --- thread window ---
  threadDialog: (id: number) => `Замечание ${id}`,
  close: 'Закрыть',
  authorUser: 'Вы',
  authorAgent: 'Агент',
  kindLabel: {
    comment: '',
    reply: 'Ответ',
    reopen: 'Возвращено',
    accept: 'Принято',
    dismiss: 'Удалено',
    question: 'Вопрос',
    resolution: 'Отчёт',
  },
  messages: 'Переписка',
  filesChanged: 'Изменённые файлы',
  elementNotFoundNotice: 'Элемент не найден на странице',
  actions: {
    accept: 'Принять',
    reopen: 'Вернуть',
    reopenFromHistory: 'Вернуть в работу',
    reply: 'Ответить',
    edit: 'Изменить',
    dismiss: 'Удалить',
  },
  replyField: 'Ответ агенту',
  replyPlaceholder: 'Ваш ответ',
  reopenField: 'Уточнение к возврату',
  reopenPlaceholder: 'Что нужно исправить?',
  editField: 'Новый текст замечания',

  // --- pins ---
  pinLabel: (id: number, status: string) => `Замечание ${id}: ${status}`,

  // --- panel ---
  panel: 'Замечания',
  panelClose: 'Закрыть панель замечаний',
  tabs: 'Разделы замечаний',
  tabActive: 'Активные',
  tabHistory: 'История',
  emptyActive: 'Активных замечаний нет',
  emptyHistory: 'История пуста',
  loading: 'Загрузка замечаний',
  loadError: 'Не удалось загрузить замечания',
  retry: 'Повторить',
  offline: 'Нет связи с сервером',
  elementMissing: 'элемент не найден',
  rowLabel: (id: number, status: string, text: string) => `Замечание ${id}, ${status}: ${text}`,
  agentAnswer: 'Ответ агента',
} as const;
