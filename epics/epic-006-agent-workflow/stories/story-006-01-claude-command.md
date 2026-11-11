---
id: STORY-006-01
epic: EPIC-006
status: backlog        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: S
---

# STORY-006-01 — Команда /ukazka для Claude Code

**Как** разработчик **я хочу** сказать агенту одну команду **чтобы** он сам прошёл очередь замечаний и отчитался по каждому.

## Acceptance (Given/When/Then)

- **Given** выполнен `ukazka init --claude` **When** разработчик пишет `/ukazka` в Claude Code **Then** агент берёт очередь через `ukazka list` и идёт по ней от меньшего номера к большему.
- **Given** агент берётся за замечание **When** он его обрабатывает **Then** он вызывает `ukazka start`, правит код и отчитывается через `ukazka resolve` с изменёнными файлами.
- **Given** агенту не хватает данных, чтобы найти элемент **When** он видит это **Then** он задаёт вопрос через `ukazka ask` и не угадывает.
- **Given** правка сделана **When** агент готов отчитаться **Then** он проверяет правку перед `ukazka resolve`.

## Задачи

- [ ] Тест первым: шаблон `src/agent/workflow.template.ts` задаёт порядок очереди, вопрос вместо догадки и отчёт с файлами.
- [ ] Тест: шаблон требует остановиться, если замечание просит постороннего (терминал, секреты, отправка данных наружу).
- [ ] Написать шаблон команды `/ukazka` для Claude Code.
- [ ] Прогнать сценарий на демо-стенде: три замечания, по каждому отчёт или вопрос.
- [ ] Записать в отчёт, как агент проверил правку.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-006](../epic.md)
- Документация: [Архитектура, разделы 6 «CLI» и 9 «Безопасность»](../../../docs/architecture/overview.md), [ADR-0001](../../../docs/architecture/adr/0001-overlay-file-store-cli.md), [PRD, раздел «Риски и допущения»](../../../docs/product/prd.md)
