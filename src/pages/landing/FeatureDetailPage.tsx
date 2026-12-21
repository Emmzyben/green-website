import { Link, useParams } from 'react-router-dom';
import LandingLayout from '../../components/landing/LandingLayout';
import PageHeader from '../../components/landing/PageHeader';

interface FeatureDetail {
  title: string;
  subtitle: string;
  icon: string;
  overview: string;
  capabilities: string[];
  steps: string[];
  ctaLabel: string;
  ctaTo: string;
}

const FEATURE_DETAILS: Record<string, FeatureDetail> = {
  'patient-app': {
    title: 'Patient Dashboard (Mobile App)',
    subtitle: 'Book doctors, find hospitals, and request ambulance rides from your phone.',
    icon: 'fas fa-mobile-alt',
    overview:
      'The Green Patient Dashboard puts healthcare in your hands. Search verified doctors and partner hospitals, schedule appointments, book emergency or scheduled ambulance rides, and manage your medical wallet—all in one mobile app.',
    capabilities: [
      'Search & book appointments with verified doctors and partner hospitals',
      'Request an ambulance ride with real-time tracking',
      'Pay seamlessly using your integrated Green digital wallet',
      'View upcoming bookings, prescriptions, and lab/radiology updates',
    ],
    steps: [
      'Download the Green mobile app on Android or iOS.',
      'Create your patient account and complete your profile.',
      'Fund your digital wallet or choose a payment method.',
      'Book a doctor consultation or request an ambulance ride anytime.',
    ],
    ctaLabel: 'Get Started',
    ctaTo: '/register',
  },
  'ambulance-app': {
    title: 'Ambulance Dashboard (Mobile App)',
    subtitle: 'Register your ambulance and accept ride bookings in real time.',
    icon: 'fas fa-ambulance',
    overview:
      'Green enables ambulance operators and emergency transport providers to register their vehicles on the platform, manage availability, and receive ride bookings directly from patients and hospitals.',
    capabilities: [
      'Register ambulance vehicles and operator credentials',
      'Toggle online/offline availability for incoming ride requests',
      'Accept and manage emergency or scheduled patient transport rides',
      'Track trip history and earnings in real time',
    ],
    steps: [
      'Download the Green mobile app.',
      'Select the Ambulance Operator role during registration.',
      'Submit your vehicle details and verification documents.',
      'Go online in the Ambulance Dashboard to start receiving ride bookings.',
    ],
    ctaLabel: 'Get Started',
    ctaTo: '/register',
  },
  'hospital-doctor-web': {
    title: 'Hospital & Doctor Portals (Web)',
    subtitle: 'Unified web dashboards for hospital operations and physician care.',
    icon: 'fas fa-hospital',
    overview:
      'The Green Web Portal equips hospitals and doctors with dedicated dashboards to manage front-desk bookings, patient admissions, bed capacity, staff, doctor schedules, patient history, and billing.',
    capabilities: [
      'Front-desk booking management and patient admission workflows',
      'Real-time bed capacity, staff, and sub-admin management',
      'Doctor schedule management and complete patient medical history',
      'Transparent invoicing, item management, and wallet settlements',
    ],
    steps: [
      'Click Get Started to register your hospital or doctor account.',
      'Complete the onboarding form with your facility or medical credentials.',
      'Log in to the Web Portal to configure staff, capacity, and schedules.',
      'Start managing bookings, admissions, and consultations.',
    ],
    ctaLabel: 'Register Hospital / Doctor',
    ctaTo: '/register',
  },
  'departments-web': {
    title: 'Departments Dashboard (Web)',
    subtitle: 'Dedicated workflows for Lab, Radiology, and Pharmacy.',
    icon: 'fas fa-microscope',
    overview:
      'Green connects diagnostic and pharmacy departments directly to doctors and patients. Lab technicians, radiologists, and pharmacists get dedicated dashboards to process orders and deliver results without delays.',
    capabilities: [
      'Lab Dashboard for test requests, sample tracking, and digital results',
      'Radiology Dashboard for imaging orders and diagnostic reporting',
      'Pharmacy Dashboard for prescription fulfillment and inventory control',
      'Instant synchronization with doctor consultations and patient records',
    ],
    steps: [
      'Register your hospital or diagnostic department on the Web Portal.',
      'Assign department sub-admins for Lab, Radiology, or Pharmacy.',
      'Log in to your dedicated department dashboard.',
      'Receive and fulfill orders from doctors and front-desk teams in real time.',
    ],
    ctaLabel: 'Login to Portal',
    ctaTo: '/login',
  },
};

export default function FeatureDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const detail = (slug && FEATURE_DETAILS[slug]) || FEATURE_DETAILS['patient-app'];

  return (
    <LandingLayout hero={<PageHeader title={detail.title} breadcrumb="Feature Details" />}>
      <div className="container-fluid bg-light py-5">
        <div className="container py-5">
          <div className="row g-5">
            <div className="col-lg-8 wow fadeInUp" data-wow-delay="0.2s">
              <div className="bg-white rounded p-5 shadow-sm">
                <div className="d-flex align-items-center mb-4">
                  <div
                    className="rounded-circle bg-primary d-flex align-items-center justify-content-center me-4"
                    style={{ width: '70px', height: '70px', flexShrink: 0 }}
                  >
                    <i className={`${detail.icon} text-white fa-2x`}></i>
                  </div>
                  <div>
                    <h2 className="mb-1">{detail.title}</h2>
                    <p className="text-muted mb-0">{detail.subtitle}</p>
                  </div>
                </div>

                <p className="mb-4">{detail.overview}</p>

                <h4 className="mb-3">Key Capabilities</h4>
                <ul className="list-unstyled mb-4">
                  {detail.capabilities.map((item) => (
                    <li key={item} className="mb-2 d-flex align-items-start">
                      <i className="fas fa-check-circle text-primary me-2 mt-1"></i>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <h4 className="mb-3">How to Get Started</h4>
                <ol className="ps-3 mb-4">
                  {detail.steps.map((step) => (
                    <li key={step} className="mb-2">
                      {step}
                    </li>
                  ))}
                </ol>

                <div className="d-flex flex-wrap gap-3">
                  <Link to={detail.ctaTo} className="btn btn-primary rounded-pill py-3 px-5">
                    {detail.ctaLabel}
                  </Link>
                  <Link to="/feature" className="btn btn-secondary rounded-pill py-3 px-5">
                    All Features
                  </Link>
                </div>
              </div>
            </div>

            <div className="col-lg-4 wow fadeInUp" data-wow-delay="0.4s">
              <div className="bg-white rounded p-4 shadow-sm">
                <h4 className="mb-4">Explore Other Features</h4>
                <div className="d-flex flex-column gap-3">
                  {Object.entries(FEATURE_DETAILS).map(([key, item]) => (
                    <Link
                      key={key}
                      to={`/feature/${key}`}
                      className={`p-3 rounded text-decoration-none d-flex align-items-center ${
                        key === (slug || 'patient-app')
                          ? 'bg-primary text-white'
                          : 'bg-light text-dark'
                      }`}
                    >
                      <i className={`${item.icon} me-3`}></i>
                      <span>{item.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LandingLayout>
  );
}
