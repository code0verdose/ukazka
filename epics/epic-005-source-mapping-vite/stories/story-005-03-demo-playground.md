---
id: STORY-005-03
epic: EPIC-005
status: in-progress        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: S
---

# STORY-005-03 — Демо-стенд для проверки

**Как** разработчик **я хочу** запустить готовую страницу с инструментом одной командой **чтобы** проверить его до подключения к своему проекту.

## Acceptance (Given/When/Then)

- **Given** клон репозитория **When** разработчик запускает `pnpm demo` **Then** поднимается стенд на Vite и React 19 с оверлеем.
- **Given** стенд запущен **When** разработчик включает режим отладки, выбирает элемент и пишет замечание **Then** файл замечания появляется в `.ukazka/notes/` корня проекта.
- **Given** замечание создано на стенде **When** агент выполняет `ukazka list` **Then** в выводе видны файл и строка из `examples/vite-react`.

## Задачи

- [x] Создать `examples/vite-react` на Vite и React 19 с списком, `map` и карточками.
- [x] Добавить скрипт `pnpm demo` в `package.json`.
- [x] Подключить плагин в конфиге стенда одной строкой.
- [ ] Описать шаги ручной проверки в `docs/`.
- [ ] Прогнать ручную проверку и записать результат в отчёт по истории.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-005](../epic.md)
- Документация: [Архитектура, разделы 2 «Модули» и 11 «Тесты»](../../../docs/architecture/overview.md), [PRD](../../../docs/product/prd.md)

## Расхождения

- Acceptance 1 (`pnpm demo` поднимает стенд): скрипт `demo` есть в корневом `package.json`, стенд `examples/vite-react` с плагином в `vite.config.ts`. Запуска не записано.
- Acceptance 2 и 3 (замечание со стенда попадает в `.ukazka/notes/`, `ukazka list` показывает файл и строку из `examples/vite-react`): ручного прогона не найдено.
- Задача «описать шаги ручной проверки в `docs/`» не выполнена: в `docs/` шагов нет.
