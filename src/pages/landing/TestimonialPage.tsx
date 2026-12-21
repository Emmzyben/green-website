import LandingLayout from '../../components/landing/LandingLayout';
import PageHeader from '../../components/landing/PageHeader';
import TestimonialSection from '../../components/landing/TestimonialSection';

export default function TestimonialPage() {
  return (
    <LandingLayout hero={<PageHeader title="Our Testimonial" breadcrumb="Testimonial" />}>
      <TestimonialSection />
    </LandingLayout>
  );
}
