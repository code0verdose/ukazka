import { NAV_LINKS } from '../demo-content.constant';
import classes from './site-footer.module.css';

export function SiteFooter() {
  return (
    <footer className={classes.footer}>
      <div className={classes.inner}>
        <p className={classes.note}>Демо-стенд ukazka. Данные вымышленные.</p>
        <nav aria-label="Ссылки в подвале">
          <ul className={classes.list}>
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
