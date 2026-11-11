---
id: STORY-006-03
epic: EPIC-006
status: backlog        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: S
---

# STORY-006-03 — ukazka init: установка в проект

**Как** разработчик **я хочу** одной командой поставить команду агента в проект или глобально **чтобы** не копировать файлы руками.

## Acceptance (Given/When/Then)

- **Given** проект без инструкций **When** разработчик запускает `ukazka init --claude --codex` **Then** в проект ставятся инструкции для обоих агентов.
- **Given** инструкции уже установлены **When** `ukazka init` запущен повторно **Then** файлы не дублируются и не растут.
- **Given** запуск `ukazka init --global` **When** команда выполняется **Then** инструкция ставится глобально, а не в проект.
- **Given** неверный вызов `ukazka init` **When** команда запущена **Then** код выхода `2`.

## Задачи

- [ ] Тесты первыми: установка в проект, повторный запуск ничего не меняет, `--global`.
- [ ] Тест: флаги `--claude` и `--codex`, код выхода `2` при неверном вызове.
- [ ] Реализовать `init` в `src/cli` и шаблоны установки в `src/agent`.
- [ ] Проверить, что повторный запуск не меняет файлы, уже совпадающие с шаблоном.
- [ ] Описать установку в README.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-006](../epic.md)
- Документация: [Архитектура, раздел 6 «CLI»](../../../docs/architecture/overview.md), [ADR-0001](../../../docs/architecture/adr/0001-overlay-file-store-cli.md)
