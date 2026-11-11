---
id: STORY-005-02
epic: EPIC-005
status: review        # backlog|ready|in-progress|review|done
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

- [x] Тест первым: плагин активен только в режиме `serve`, на `build` не применяется.
- [x] Реализовать `src/vite/ukazka.plugin.ts`: преобразование через `transform` и подключение оверлея.
- [x] Встроить обработчик `/__ukazka` в dev-сервер.
- [ ] Проверить хуки преобразования на Vite 5 и Vite 8 (Rolldown).
- [ ] Проверить продакшен-сборку демо-стенда поиском по `dist`: ни атрибута, ни оверлея.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-005](../epic.md)
- Документация: [PRD, раздел «Нефункциональные требования»](../../../docs/product/prd.md), [Архитектура, разделы 1 и 10](../../../docs/architecture/overview.md), [ADR-0002](../../../docs/architecture/adr/0002-source-location-attribute.md)

## Расхождения

- Acceptance 1 (dev-сервер Vite 5 или Vite 8, оверлей подключён, health отвечает): подтверждено модульными тестами плагина на моках хуков (`src/vite/ukazka.plugin.test.ts`). Живого запуска на Vite 5 и Vite 8 не найдено; задача «проверить хуки на Vite 5 и Vite 8» не выполнена.
- Acceptance 2 (сборка без `data-uk-src` и оверлея): плагин работает только при `apply: 'serve'` (`src/vite/ukazka.plugin.ts`), тест «runs on the dev server only». Проверки `dist` поиском не найдено.

## Проверка вживую

- Живой прогон: плагин проверен на Vite 5.4, 6.4, 7.3 и 8.3 (вставка скрипта, отдача оверлея, поток событий, завершение); продакшен-сборка демо без атрибута и оверлея.
