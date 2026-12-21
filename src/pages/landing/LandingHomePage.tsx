import LandingLayout from '../../components/landing/LandingLayout';
import HeroCarousel from '../../components/landing/HeroCarousel';
import FeaturesSection from '../../components/landing/FeaturesSection';
import AboutSection from '../../components/landing/AboutSection';
import FactCounterSection from '../../components/landing/FactCounterSection';
import MobileAppSection from '../../components/landing/MobileAppSection';
import TestimonialSection from '../../components/landing/TestimonialSection';

export default function LandingHomePage() {
  return (
    <LandingLayout hero={<HeroCarousel />}>
      <FeaturesSection />
      <AboutSection />
      <FactCounterSection />
      <MobileAppSection />
      <TestimonialSection />
    </LandingLayout>
  );
}
