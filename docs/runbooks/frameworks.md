# Подключение ukazka

Установите сборку в корне приложения. Если есть локальный архив, укажите путь к нему.

```bash
pnpm add -D ./ukazka-0.1.0.tgz
npx --no ukazka init
```

Для установки из приватной ветки с готовой сборкой используйте
`pnpm add -D github:code0verdose/ukazka#release` после публикации нужной версии.
В CI дайте git доступ на чтение через секрет CI или deploy key. Не записывайте токен
в URL зависимости. Закрепите версию lock-файлом. Пакет нужен на этапе сборки,
если конфигурация импортирует его статически.

| Стек | Откуда берётся место в коде | Нужен отдельный процесс |
|---|---|---|
| Vite + React, Vue 3, Svelte 5 | JSX, TSX, шаблоны .vue и .svelte | Нет |
| Next.js 16, App Router или Pages Router | .js, .jsx, .tsx до компиляции | Да |
| Nuxt 4 с Vite, SvelteKit с Vite | шаблоны .vue и .svelte | Да |
| Astro | атрибуты dev-панели Astro | Да |
| Любая локальная страница | селектор, текст, стили и геометрия | Да |

## Vite + React, Vue или Svelte

В `vite.config.ts` поставьте `ukazka()` перед плагином фреймворка. Пример для Vue.

```ts
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { ukazka } from 'ukazka/vite';

export default defineConfig({ plugins: [ukazka(), vue()] });
```

Для React оставьте свой `react()`, для Svelte — `svelte()`. Запустите привычную
команду разработки. Обработчик и скрипт подключаются автоматически.

## Отдельный сервер для остальных примеров

В другом терминале из папки приложения запустите команду с точным origin страницы.
Замените порт 3000 на порт приложения. Для нескольких источников повторите флаг.
`localhost` и `127.0.0.1` считаются разными именами.

```bash
npx --no ukazka serve --allow-origin http://localhost:3000
```

Оставьте процесс работающим, пока нужны замечания. Сервер слушает только
`127.0.0.1:4747`. Если порт занят, добавьте `--port 4748` и поменяйте порт в URL
скрипта. Для обычного скрипта нужен `crossorigin="anonymous"`, чтобы браузер
передал Origin. При ошибке 403 сверьте разрешённый адрес с `location.origin`.

## Next.js 16

В `next.config.ts` передайте готовую конфигурацию и фазу. Если экспорт уже функция,
оберните её результат. В монорепозитории третий аргумент позволяет явно указать
абсолютный корень из вывода `ukazka serve`.

```ts
import type { NextConfig } from 'next';
import { withUkazka } from 'ukazka/next';

const config: NextConfig = {};
export default (phase: string) => withUkazka(config, phase);
```

В `.env.development.local` добавьте строку и перезапустите dev-сервер.

```dotenv
NEXT_PUBLIC_INSPECTOR_URL=http://127.0.0.1:4747/__ukazka/overlay.js
```

Импортируйте `Script` из `next/script` по умолчанию. Вставьте блок внутри
`body` в `app/layout.tsx` или рядом с `Component` в `pages/_app.tsx`.

```tsx
{process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_INSPECTOR_URL && (
  <Script
    src={process.env.NEXT_PUBLIC_INSPECTOR_URL}
    strategy="afterInteractive"
    crossOrigin="anonymous"
  />
)}
```

Запустите `next dev` или `next dev --webpack`. Правила загрузчика действуют только
в фазе dev-сервера. Отдельный сервер нужен для обоих сборщиков.

## Nuxt 4

Добавьте настройки в `nuxt.config.ts`, сохранив существующие плагины и скрипты.
Блок `$development` ограничивает подключение режимом разработки.

```ts
import { ukazka } from 'ukazka/vite';

export default defineNuxtConfig({
  $development: {
    vite: { plugins: [ukazka({ sourceOnly: true })] },
    app: {
      head: {
        script: [{
          src: 'http://127.0.0.1:4747/__ukazka/overlay.js',
          crossorigin: 'anonymous',
          defer: true,
          tagPosition: 'bodyClose',
        }],
      },
    },
  },
});
```

## SvelteKit

В `vite.config.ts` добавьте плагин до `sveltekit()`.

```ts
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { ukazka } from 'ukazka/vite';

export default defineConfig({
  plugins: [ukazka({ sourceOnly: true }), sveltekit()],
});
```

В `src/hooks.client.ts` добавьте загрузку скрипта.

```ts
if (import.meta.env.DEV) {
  const script = document.createElement('script');
  script.crossOrigin = 'anonymous';
  script.src = 'http://127.0.0.1:4747/__ukazka/overlay.js';
  document.head.append(script);
}
```

## Astro

При включённой dev-панели вставьте тег перед закрывающим `</body>` в общем
макете. Оставьте его без `defer` и `async`, чтобы прочитать координаты до очистки
атрибутов панелью Astro. Для монорепозитория вместо `process.cwd()` укажите
абсолютный корень, который напечатал `ukazka serve`.

```astro
{import.meta.env.DEV && (
  <script is:inline data-astro-root={process.cwd()} crossorigin="anonymous"
    src="http://127.0.0.1:4747/__ukazka/overlay.js"></script>
)}
```

## Другие локальные страницы

Добавьте тег только в шаблон разработки. Для приложений с гидратацией загрузите
его после инициализации клиентского приложения.

```html
<script defer crossorigin="anonymous" src="http://127.0.0.1:4747/__ukazka/overlay.js"></script>
```

## Проверка и ограничения

Нажмите Alt+U, выберите заголовок, введите замечание и нажмите Enter. Запустите
`npx --no ukazka list` из той же папки. Для обычного элемента поддерживаемого
шаблона проверьте путь и строку. Колонки Astro передаются как их выдаёт Astro.

Плагин берёт компиляторы Vue и Svelte из приложения. Поддерживаются встроенные
HTML-шаблоны Vue и синтаксис Svelte 5. Для внешних шаблонов, Pug, неразобранного
кода и элементов из зависимостей точного места может не быть. Остаются DOM-якоря.
В режиме `sourceOnly` плагин только размечает элементы. За HTTP отвечает
`ukazka serve`, а за загрузку оверлея — код приложения.
