import { Badge, Button, Card, TextInput } from '@mantine/core';
import classes from './mantine-showcase.module.css';

export function MantineShowcase() {
  return (
    <section className={classes.section} aria-labelledby="showcase-title">
      <h2 id="showcase-title">Компоненты Mantine</h2>
      <Card withBorder padding="lg" radius="md">
        <div className={classes.row}>
          <Badge color="teal">Активно</Badge>
          <Badge color="grape" variant="outline">
            Черновик
          </Badge>
        </div>
        <TextInput label="Название проекта" placeholder="Например, лендинг" mt="md" />
        <div className={classes.row}>
          <Button type="button">Сохранить</Button>
          <Button type="button" variant="light" color="red">
            Удалить
          </Button>
        </div>
      </Card>
    </section>
  );
}
