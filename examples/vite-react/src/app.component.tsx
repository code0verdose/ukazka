import { AboutPage } from './pages/about-page.component';
import { HomePage } from './pages/home-page.component';

/** Picks the page by `location.pathname`; the demo has no router on purpose. */
export function App() {
  return location.pathname === '/about' ? <AboutPage /> : <HomePage />;
}
