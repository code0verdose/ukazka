export const SHELL_STRINGS = {
  toolbarGroup: 'Инструменты отладки',
  enable: 'Включить режим отладки',
  disable: 'Выключить режим отладки',
  xray: 'Рентген',
  layers: 'Слои',
  notes: 'Замечания',
  copyCommand: 'Скопировать команду для агента',
  copied: 'Команда скопирована',
  copyFailed: 'Не удалось скопировать команду',
  noteCount: (count: number) => `Активных замечаний: ${count}`,
  reviewWaiting: 'Есть замечания на проверку',
} as const;
