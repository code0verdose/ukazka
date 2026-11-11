import { NAV_LINKS } from '../demo-content.constant';
import classes from './site-header.module.css';

export function SiteHeader() {
  return (
    <header className={classes.header}>
      <div className={classes.inner}>
        <a className={classes.brand} href="/">
          Студия Пример
        </a>
        <nav aria-label="Основная навигация">
          <ul className={classes.list}>
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  className={classes.link}
                  href={link.href}
                  aria-current={location.pathname === link.href ? 'page' : undefined}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
