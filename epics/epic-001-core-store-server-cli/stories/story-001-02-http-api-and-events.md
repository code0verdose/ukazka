---
id: STORY-001-02
epic: EPIC-001
status: backlog        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: M
---

# STORY-001-02 — API замечаний и живые обновления

**Как** разработчик **я хочу** создавать замечания со страницы и сразу видеть изменения статуса **чтобы** не перезагружать страницу после работы агента.

## Acceptance (Given/When/Then)

- **Given** обработчик запущен **When** приходит `POST /api/notes` с корректным телом **Then** ответ `201 { note }` и новый файл в `.ukazka/notes/`.
- **Given** запрос с чужим `Host` или чужим `Origin` **When** он меняет данные **Then** сервер отвечает `403`, файл не создаётся.
- **Given** тело JSON больше 256 КБ без вложений или текст сообщения длиннее 4000 знаков **When** запрос приходит **Then** сервер отказывает по лимиту и ничего не пишет.
- **Given** подписчик открыл `GET /api/events` **When** агент выполняет `ukazka resolve` **Then** подписчик получает событие `note` с новым состоянием без повторного запроса страницы.
- **Given** по HTTP приходит действие `start`, `resolve` или `ask` **When** обработчик его получает **Then** он отказывает: действия агента принимаются только через CLI.

## Задачи

- [ ] Тесты первыми: `GET /api/health`, `GET /api/notes`, `POST /api/notes`, `POST /api/notes/:id/actions`.
- [ ] Реализовать проверки `Host` и `Origin` в `src/core/http.middleware.ts`.
- [ ] Реализовать лимиты тела, вложений и текста сообщения.
- [ ] Реализовать `GET /api/events` (SSE): событие `note`, комментарий-пульс раз в 25 секунд.
- [ ] Следить за `.ukazka/notes/` через `fs.watch` с повторным обходом папки как страховкой.
- [ ] Тест: `start`, `resolve`, `ask` по HTTP не принимаются; `409` при недопустимом переходе.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-001](../epic.md)
- Документация: [Архитектура, разделы 5 «HTTP API» и 9 «Безопасность»](../../../docs/architecture/overview.md), [ADR-0001](../../../docs/architecture/adr/0001-overlay-file-store-cli.md)
