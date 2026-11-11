import classes from './hover-tile.module.css';

export function HoverTile() {
  return (
    <section className={classes.section} aria-labelledby="hover-title">
      <h2 id="hover-title">Наведите курсор</h2>
      <div className={classes.tile}>
        <p className={classes.caption}>Плитка меняет вид при наведении</p>
        <span className={classes.hint}>Здесь появляется подсказка</span>
      </div>
    </section>
  );
}
