---
id: STORY-002-04
epic: EPIC-002
status: review        # backlog|ready|in-progress|review|done
blocked: false
priority: must
estimate: M
---

# STORY-002-04 — Якорь элемента для агента

**Как** агент **я хочу** получить место в коде, компоненты, селектор и текст элемента **чтобы** найти код без угадывания.

## Acceptance (Given/When/Then)

- **Given** элемент с `data-uk-src="src/pages/pricing/ui/plan-card.component.tsx:42:7"` **When** строится якорь **Then** `source` содержит файл, строку и колонку, путь от корня проекта с прямыми слэшами.
- **Given** элемент из библиотеки без атрибута **When** строится якорь **Then** `components` содержит цепочку React-компонентов из fiber, ближайший первым, а `sourceNearest` даёт ближайшего предка с атрибутом и число шагов до него.
- **Given** выбранный элемент **When** якорь собран **Then** в нём есть `selector`, `path`, `tag`, `text` до 160 знаков, `attrs` (`src`, `alt`, `href`, `name`, `type`, `placeholder`), `rect` и ключевые стили.
- **Given** несколько элементов в `map` с одинаковым `data-uk-src` **When** строится якорь **Then** `sourceIndex` даёт порядковый номер элемента среди них.

## Задачи

- [x] Тесты первыми: `source`, `sourceNearest` с числом шагов, `sourceIndex`, обрезка `text` до 160 знаков.
- [x] Реализовать `src/overlay/anchor/anchor.util.ts`; экспорты `src/overlay/anchor/index.ts` сохранить без изменения сигнатур.
- [x] Читать цепочку компонентов из `__reactFiber$…` на DOM-узле.
- [x] Строить `selector` и тестом проверять, что он уникален в документе.
- [x] Снимать ключевые вычисленные стили: display, position, размеры, отступы, gap, шрифт, цвета, скругление.

## Definition of Done

- [ ] Тесты написаны первыми (TDD), проходят, изменённый код покрыт (строки + ветки)
- [ ] Commit-гейт зелёный (test-coverage, security-auditor, production-readiness, commit-hygiene)
- [ ] Документация обновлена (docs/)
- [ ] a11y-проверка (для UI-историй): клавиатура, фокус, семантика/ARIA
- [ ] i18n: строки вынесены в ключи, хардкода нет (для UI-историй)

## Ссылки

- Эпик: [EPIC-002](../epic.md)
- Документация: [Архитектура, разделы 3 «Модель данных» и 7 «Привязка к исходникам»](../../../docs/architecture/overview.md), [Оверлей: поведение и вид, раздел 10](../../../docs/architecture/overlay-ux.md), [ADR-0002](../../../docs/architecture/adr/0002-source-location-attribute.md)

## Расхождения

- Текст истории устарел: путь `src/overlay/anchor/anchor.util.ts` в Задачах. Реализация лежит в `src/overlay/anchor/anchor-builder.util.ts`, экспорт в `src/overlay/anchor/index.ts`.
