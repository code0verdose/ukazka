---
id: STORY-007-01
epic: EPIC-007
status: review
blocked: false
priority: should
estimate: L
---

# STORY-007-01 — Next.js: загрузчик и подключение

**Как** разработчик **я хочу** подключить инструмент к проекту на Next.js **чтобы** пользоваться им и там.

## Acceptance (Given/When/Then)

- **Given** проект на Next.js 16 в dev-режиме с Turbopack **When** загрузчик обрабатывает JSX **Then** у элементов есть `data-uk-src` с верными файлом и строкой.
- **Given** тот же проект с webpack **When** dev-сервер запущен **Then** атрибуты и оверлей работают так же.
- **Given** проект собран через `next build` **When** сборка завершена **Then** в ней нет атрибута и оверлея.
- **Given** подключённый проект **When** разработчик оставляет замечание и агент отчитывается **Then** полный круг проходит без правок кода проекта.

## Задачи

- [x] Тесты первыми: загрузчик использует то же преобразование, что и плагин Vite.
- [x] Реализовать загрузчик для Next.js и подключение обработчика в dev-режиме.
- [x] Проверить Turbopack и webpack на живом приложении Next.js 16.
- [x] Проверить продакшен-сборку `next build` поиском по `.next`: ни атрибута, ни оверлея.
- [x] Записать результат полного круга в отчёт по истории.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [x] Документация обновлена (docs/)

## Ссылки

- Эпик: [EPIC-007](../epic.md)
- Документация: [Архитектура, разделы 1 и 7](../../../docs/architecture/overview.md), [ADR-0002](../../../docs/architecture/adr/0002-source-location-attribute.md)

## Проверка 14.12.2026

Next.js 16.5.1, App Router. В Chromium на Turbopack и webpack заголовок получил
`src/app/page.tsx:3:3`. Пройден цикл Alt+U → выбор → Enter → CLI start и resolve →
«Принять» → done. Клиентский компонент в .js также получил координаты.
Обе сборки next build прошли. В .next/server и .next/static отсутствуют
data-uk-src, __ukazka и ukazka-root. Использована переменная из .env.development.local.
Pages Router отдельно не проверялся.
