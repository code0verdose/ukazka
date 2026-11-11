import { FEATURES } from '../demo-content.constant';
import { FeatureCard } from './feature-card.component';
import classes from './feature-grid.module.css';

export function FeatureGrid() {
  return (
    <section id="features" className={classes.section} aria-labelledby="features-title">
      <h2 id="features-title">Возможности</h2>
      <ul className={classes.grid}>
        {FEATURES.map((feature) => (
          <li key={feature.id}>
            <FeatureCard feature={feature} />
          </li>
        ))}
      </ul>
    </section>
  );
}
