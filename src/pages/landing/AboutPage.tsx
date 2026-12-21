import LandingLayout from '../../components/landing/LandingLayout';
import PageHeader from '../../components/landing/PageHeader';
import AboutSection from '../../components/landing/AboutSection';
import FactCounterSection from '../../components/landing/FactCounterSection';
import FeaturesSection from '../../components/landing/FeaturesSection';

export default function AboutPage() {
  return (
    <LandingLayout hero={<PageHeader title="About Us" breadcrumb="About" />}>
      <AboutSection />
      <FactCounterSection />
      <FeaturesSection />
    </LandingLayout>
  );
}
