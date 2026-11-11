---
id: STORY-001-04
epic: EPIC-001
status: backlog        # backlog|ready|in-progress|review|done
blocked: false
priority: should
estimate: S
---

# STORY-001-04 — Отдельный сервер ukazka serve

**Как** разработчик **я хочу** запустить обработчик отдельным процессом **чтобы** пользоваться инструментом на стеке без плагина.

## Acceptance (Given/When/Then)

- **Given** проект без плагина Vite **When** разработчик запускает `ukazka serve` **Then** обработчик слушает `127.0.0.1:4747` и отвечает `GET /__ukazka/api/health` с `name: "ukazka"`.
- **Given** запуск `ukazka serve --port 5050` **When** сервер стартует **Then** он слушает порт `5050`.
- **Given** сервер запущен **When** приходит запрос с чужим `Host` **Then** сервер отвечает `403`.
- **Given** порт уже занят **When** запускается `ukazka serve` **Then** команда завершается с кодом `1` и понятным сообщением, а не молча.

## Задачи

- [ ] Тесты первыми: сервер слушает только `127.0.0.1`, порт по умолчанию `4747`, флаг `--port`.
- [ ] Реализовать `src/core/standalone.server.ts` поверх того же обработчика, что у плагина Vite.
- [ ] Тест: набор маршрутов совпадает с плагином, контракт не расходится.
- [ ] Отдавать `overlay.js` по `GET /__ukazka/overlay.js`.
- [ ] Тест: отказы по `Host` и `Origin` такие же, как в STORY-001-02.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-001](../epic.md)
- Документация: [Архитектура, разделы 1, 5, 9, 10](../../../docs/architecture/overview.md), [ADR-0001](../../../docs/architecture/adr/0001-overlay-file-store-cli.md)
