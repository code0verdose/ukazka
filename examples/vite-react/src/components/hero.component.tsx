import { Button } from '@mantine/core';
import classes from './hero.module.css';

export function Hero() {
  return (
    <section className={classes.hero} aria-labelledby="hero-title">
      <div className={classes.text}>
        <h1 id="hero-title" className={classes.title}>
          Покажите на странице, что поправить
        </h1>
        <p className={classes.lead}>
          Оставьте замечание прямо на элементе, а агент найдёт нужную строку кода.
        </p>
        <div className={classes.actions}>
          <Button component="a" href="/about">
            Узнать больше
          </Button>
          <Button variant="default" component="a" href="#features">
            Возможности
          </Button>
        </div>
      </div>
      <img
        className={classes.image}
        src="/hero.svg"
        width="640"
        height="400"
        alt="Макет страницы с карточками"
      />
    </section>
  );
}
