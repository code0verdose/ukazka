import { Badge } from '@mantine/core';
import type { Feature } from '../demo-content.constant';
import classes from './feature-card.module.css';

interface FeatureCardProps {
  feature: Feature;
}

export function FeatureCard({ feature }: FeatureCardProps) {
  return (
    <article className={classes.card}>
      <div className={classes.top}>
        <h3 className={classes.title}>{feature.title}</h3>
        <Badge variant="light" className={classes.tag}>
          {feature.tag}
        </Badge>
      </div>
      <p className={classes.text}>{feature.text}</p>
    </article>
  );
}
