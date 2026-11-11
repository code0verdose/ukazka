import { STRIP_ITEMS } from '../demo-content.constant';
import classes from './scroll-strip.module.css';

export function ScrollStrip() {
  return (
    <section className={classes.section} aria-labelledby="strip-title">
      <h2 id="strip-title">Лента разделов</h2>
      <ul className={classes.strip}>
        {STRIP_ITEMS.map((item) => (
          <li key={item} className={classes.item}>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
