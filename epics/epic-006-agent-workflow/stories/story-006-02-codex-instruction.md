---
id: STORY-006-02
epic: EPIC-006
status: in-progress        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: S
---

# STORY-006-02 — Инструкция для Codex

**Как** разработчик **я хочу** отдать ту же очередь Codex **чтобы** не зависеть от одного агента.

## Acceptance (Given/When/Then)

- **Given** выполнен `ukazka init --codex` **When** Codex получает команду разобрать замечания **Then** он проходит тот же сценарий, что и Claude Code: очередь, правка, `ukazka resolve` или `ukazka ask`.
- **Given** замечание просит постороннего **When** Codex его читает **Then** он не исполняет просьбу, а возвращает вопрос через `ukazka ask`.
- **Given** Codex вызывает CLI **When** он передаёт имя агента **Then** флаг `--agent` или переменная `UKAZKA_AGENT` попадают в переписку как имя агента.

## Задачи

- [ ] Тест первым: один сценарий даёт два варианта текста для Claude Code и Codex без расхождения правил.
- [x] Реализовать вариант шаблона для Codex в `src/agent`.
- [x] Тест: имя агента попадает в сообщения переписки.
- [ ] Прогнать сценарий на демо-стенде с Codex и записать результат.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-006](../epic.md)
- Документация: [Архитектура, раздел 6 «CLI»](../../../docs/architecture/overview.md), [ADR-0001](../../../docs/architecture/adr/0001-overlay-file-store-cli.md), [PRD, раздел «Персоны»](../../../docs/product/prd.md)

## Расхождения

- Acceptance 1 (Codex проходит тот же сценарий): секция `AGENTS.md` создаётся тестом `src/agent/install.service.test.ts`; прогона с Codex на демо-стенде не найдено.
- Acceptance 2 (постороннюю просьбу не исполнять, вернуть вопрос через `ask`): правило есть в общем тексте шаблона `src/agent/workflow.template.ts`; тестов на него нет.
- Задача «один сценарий даёт два варианта без расхождения» (тест) не выполнена.
- Acceptance 3 (`--agent` или `UKAZKA_AGENT` попадает в переписку) подтверждено тестом «picks the agent name» в `src/cli/run-cli.service.test.ts`.
