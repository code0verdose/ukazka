---
id: STORY-005-02
epic: EPIC-005
status: backlog        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: M
---

# STORY-005-02 — Плагин Vite: только в dev

**Как** разработчик **я хочу** подключить инструмент одной строкой в конфиге **чтобы** он работал на dev-сервере и не попадал в продакшен.

## Acceptance (Given/When/Then)

- **Given** dev-сервер Vite 5 или Vite 8 с подключённым плагином **When** страница открыта **Then** оверлей подключён, а `GET /__ukazka/api/health` отвечает.
- **Given** выполнен `vite build` **When** сборка завершена **Then** в собранных файлах нет `data-uk-src`, оверлея и обработчика.
- **Given** плагин подключён **When** запущен dev-сервер **Then** обработчик встроен в dev-сервер, отдельный процесс не нужен.

## Задачи

- [ ] Тест первым: плагин активен только в режиме `serve`, на `build` не применяется.
- [ ] Реализовать `src/vite/ukazka.plugin.ts`: преобразование через `transform` и подключение оверлея.
- [ ] Встроить обработчик `/__ukazka` в dev-сервер.
- [ ] Проверить хуки преобразования на Vite 5 и Vite 8 (Rolldown).
- [ ] Проверить продакшен-сборку демо-стенда поиском по `dist`: ни атрибута, ни оверлея.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-005](../epic.md)
- Документация: [PRD, раздел «Нефункциональные требования»](../../../docs/product/prd.md), [Архитектура, разделы 1 и 10](../../../docs/architecture/overview.md), [ADR-0002](../../../docs/architecture/adr/0002-source-location-attribute.md)
