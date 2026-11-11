import { FillerSection } from '../components/filler-section.component';
import { HoverTile } from '../components/hover-tile.component';
import { SiteFooter } from '../components/site-footer.component';
import { SiteHeader } from '../components/site-header.component';
import classes from './about-page.module.css';

export function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className={classes.intro}>
          <h1>О проекте</h1>
          <p>Вторая страница демо-стенда: на ней проверяют переход между адресами.</p>
        </section>
        <HoverTile />
        <FillerSection index={1} />
      </main>
      <SiteFooter />
    </>
  );
}
