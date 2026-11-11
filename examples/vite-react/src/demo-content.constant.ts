export interface NavLink {
  href: string;
  label: string;
}

export interface Feature {
  id: number;
  title: string;
  text: string;
  tag: string;
}

export interface Plan {
  id: number;
  name: string;
  seats: number;
  price: string;
}

export const NAV_LINKS: readonly NavLink[] = [
  { href: '/', label: 'Главная' },
  { href: '/about', label: 'О проекте' },
];

export const FEATURES: readonly Feature[] = [
  {
    id: 1,
    title: 'Быстрый старт',
    text: 'Подключение занимает одну строку в конфиге.',
    tag: 'Новое',
  },
  {
    id: 2,
    title: 'Точные адреса',
    text: 'Каждый элемент знает свой файл и строку.',
    tag: 'Основа',
  },
  {
    id: 3,
    title: 'Работает в dev',
    text: 'В готовую сборку ничего не попадает.',
    tag: 'Безопасно',
  },
  { id: 4, title: 'Живые правки', text: 'Страница обновляется без перезагрузки.', tag: 'Удобно' },
  {
    id: 5,
    title: 'Любая вложенность',
    text: 'Карточки в сетках, списки, таблицы и формы.',
    tag: 'Гибко',
  },
  {
    id: 6,
    title: 'Свои компоненты',
    text: 'Библиотечные элементы находятся по цепочке компонентов.',
    tag: 'Умно',
  },
];

export const PLANS: readonly Plan[] = [
  { id: 1, name: 'Старт', seats: 1, price: '0 ₽' },
  { id: 2, name: 'Команда', seats: 10, price: '1 900 ₽' },
  { id: 3, name: 'Студия', seats: 40, price: '5 400 ₽' },
];

export const STRIP_ITEMS: readonly string[] = [
  'Главная',
  'Каталог',
  'Новости',
  'Отзывы',
  'Контакты',
  'Доставка',
  'Оплата',
  'Гарантии',
  'Блог',
  'Вопросы',
];

export const REPEATED_SECTIONS: readonly number[] = [1, 2, 3, 4];
