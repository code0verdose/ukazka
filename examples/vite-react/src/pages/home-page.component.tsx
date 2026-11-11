import { ContactForm } from '../components/contact-form.component';
import { FeatureGrid } from '../components/feature-grid.component';
import { FillerSection } from '../components/filler-section.component';
import { Hero } from '../components/hero.component';
import { HoverTile } from '../components/hover-tile.component';
import { MantineShowcase } from '../components/mantine-showcase.component';
import { PricingTable } from '../components/pricing-table.component';
import { ScrollStrip } from '../components/scroll-strip.component';
import { SiteFooter } from '../components/site-footer.component';
import { SiteHeader } from '../components/site-header.component';
import { REPEATED_SECTIONS } from '../demo-content.constant';

export function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <FeatureGrid />
        <MantineShowcase />
        <PricingTable />
        <ScrollStrip />
        <HoverTile />
        <ContactForm />
        {REPEATED_SECTIONS.map((index) => (
          <FillerSection key={index} index={index} />
        ))}
      </main>
      <SiteFooter />
    </>
  );
}
