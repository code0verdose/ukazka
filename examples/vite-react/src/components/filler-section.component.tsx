import classes from './filler-section.module.css';

interface FillerSectionProps {
  index: number;
}

/** Tall block that makes the page longer than two screens. */
export function FillerSection({ index }: FillerSectionProps) {
  return (
    <section className={classes.section} aria-labelledby={`filler-${index}`}>
      <h2 id={`filler-${index}`}>Раздел {index}</h2>
      <p>Длинный текст нужен, чтобы страница прокручивалась, а шапка оставалась на месте.</p>
      <p>Перед отправкой замечания проверьте, что выбран именно тот элемент, который нужен.</p>
    </section>
  );
}
