import LandingLayout from '../../components/landing/LandingLayout';
import PageHeader from '../../components/landing/PageHeader';
import FeaturesSection from '../../components/landing/FeaturesSection';

export default function FeaturePage() {
  return (
    <LandingLayout hero={<PageHeader title="Our Features" breadcrumb="Feature" />}>
      <FeaturesSection />
    </LandingLayout>
  );
}
