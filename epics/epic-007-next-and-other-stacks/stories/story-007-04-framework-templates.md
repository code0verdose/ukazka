---
id: STORY-007-04
epic: EPIC-007
status: review
blocked: false
priority: should
---

# STORY-007-04 — Vue, Nuxt, Svelte и SvelteKit

Разработчик выбирает элемент в браузере, агент видит координаты в исходном шаблоне.

- [x] Преобразование встроенных шаблонов Vue и Svelte компилятором приложения.
- [x] Режим sourceOnly для SSR без дублирования сервера и скрипта.
- [x] Проверка в Chromium от выбора заголовка до принятия ответа агента.
- [x] Проверка сборок без скрипта и атрибутов в исполняемом коде.

14.12.2026 в отдельных тестовых приложениях с общим корнем получены
`vue/App.vue:3:3`, `nuxt/app/app.vue:3:3`, `svelte/App.svelte:2:3` и
`kit/src/routes/+page.svelte:2:3`. Все четыре записи завершены со статусом done.
Версии Vue 3.5.47, Nuxt 4.7.1, Svelte 5.61.0, SvelteKit 3.5.3 и Vite 8.4.3.
[Подключение и ограничения](../../../docs/runbooks/frameworks.md).
