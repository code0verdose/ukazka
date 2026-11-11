---
id: STORY-001-03
epic: EPIC-001
status: backlog        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: M
---

# STORY-001-03 — CLI для агента: очередь, взять, отчитаться, спросить

**Как** агент **я хочу** получить очередь замечаний и отметить результат по каждому **чтобы** разработчик видел, что сделано и что непонятно.

## Acceptance (Given/When/Then)

- **Given** в очереди замечания `#2` и `#5` в статусе `open` и `#3` в статусе `in_progress` **When** агент запускает `ukazka list` **Then** выводятся `#2` и `#5` по возрастанию, а `#3` попадает только в строку-сводку.
- **Given** замечание `#2` в статусе `open` **When** агент выполняет `ukazka start 2`, затем `ukazka resolve 2 -m "..." --files a.tsx` **Then** статус идёт `open` → `in_progress` → `review`, а в переписке появляется сообщение `resolution` со списком файлов.
- **Given** замечание в статусе `done` **When** агент запускает `ukazka resolve` **Then** команда завершается с кодом `1`, выводит текст ошибки перехода, файл не меняется.
- **Given** агент вызывает CLI без нужного флага или с неизвестной командой **When** команда запущена **Then** код выхода `2`.
- **Given** замечание `#4` в статусе `in_progress` **When** агент выполняет `ukazka ask 4 -m "..."` **Then** статус становится `question`, и `ukazka list` показывает вопрос.

## Задачи

- [ ] Тесты первыми: вывод `list` (очередь, строка-сводка, `--status`, `--all`, `--json`).
- [ ] Тесты переходов для `start`, `resolve`, `ask` и кодов выхода `0`, `1`, `2`.
- [ ] Реализовать `src/cli/cli.ts` и команды `*.command.ts`.
- [ ] Команда `show` печатает пути вложений абсолютными.
- [ ] Поиск корня проекта и флаги `--root`, `--agent` (или `UKAZKA_AGENT`).
- [ ] Тест параллельной записи сервера и CLI: ни одно замечание не теряется.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-001](../epic.md)
- Документация: [Архитектура, разделы 3 «Жизненный цикл» и 6 «CLI»](../../../docs/architecture/overview.md), [ADR-0001](../../../docs/architecture/adr/0001-overlay-file-store-cli.md), [Словарь терминов](../../../docs/product/glossary.md)
