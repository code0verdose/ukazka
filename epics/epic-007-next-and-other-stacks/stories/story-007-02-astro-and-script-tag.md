---
id: STORY-007-02
epic: EPIC-007
status: in-progress        # backlog|ready|in-progress|review|done
blocked: false
priority: could
estimate: M
---

# STORY-007-02 — Astro и подключение одним скриптом

**Как** разработчик **я хочу** подключить инструмент тегом script к отдельному серверу **чтобы** пользоваться им на любом стеке.

## Acceptance (Given/When/Then)

- **Given** Astro-проект в dev-режиме **When** элемент отрисован **Then** место в коде берётся из `data-astro-source-file` и `data-astro-source-loc`.
- **Given** страница подключает оверлей тегом `<script>` с адресом отдельного сервера `ukazka serve` **When** страница загружена **Then** оверлей работает, а данные идут через HTTP-транспорт.
- **Given** страница на любом стеке без плагина **When** `ukazka serve` запущен **Then** полный круг замечания проходит.

## Задачи

- [x] Тесты первыми: чтение `data-astro-source-file` и `data-astro-source-loc` как места в коде.
- [x] Реализовать чтение атрибутов Astro при построении якоря.
- [x] Отдавать `overlay.js` отдельным сервером; адрес обработчика брать из `src` тега.
- [ ] Проверить на Astro-стенде, что место в коде берётся из атрибутов Astro.
- [ ] Проверить на странице без плагина полный круг замечания.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-007](../epic.md)
- Документация: [Архитектура, разделы 7 «Привязка к исходникам» и 8 «Транспорты»](../../../docs/architecture/overview.md), [PRD, раздел «Скоуп»](../../../docs/product/prd.md)

## Расхождения

- Acceptance 1 (место в коде из `data-astro-source-file` и `data-astro-source-loc`) и 2 (оверлей тегом `<script>` с адресом `ukazka serve`) подтверждены кодом и тестами: `src/overlay/anchor/source-reader.util.ts`, `src/overlay/shell/embedded.controller.ts`.
- Acceptance 3 (полный круг замечания на странице без плагина с `ukazka serve`): прогона не найдено.
- Задачи «проверить на Astro-стенде» и «проверить на странице без плагина» не выполнены.
