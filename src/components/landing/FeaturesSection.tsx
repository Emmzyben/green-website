import { Link } from 'react-router-dom';

export default function FeaturesSection() {
  const features = [
    {
      slug: 'patient-app',
      icon: 'fas fa-mobile-alt',
      title: 'Patient Dashboard (App)',
      delay: '0.2s',
      desc: 'Book doctor appointments, find nearby hospitals, book an ambulance ride, and manage your digital wallet on the go.',
    },
    {
      slug: 'ambulance-app',
      icon: 'fas fa-ambulance',
      title: 'Ambulance Dashboard (App)',
      delay: '0.4s',
      desc: 'Ambulance operators can register their vehicles, set availability, and accept ride bookings directly in the app.',
    },
    {
      slug: 'hospital-doctor-web',
      icon: 'fas fa-hospital',
      title: 'Hospital & Doctor (Web)',
      delay: '0.6s',
      desc: 'Manage front-desk bookings, admissions, bed capacity, doctor schedules, patient history, and billing.',
    },
    {
      slug: 'departments-web',
      icon: 'fas fa-microscope',
      title: 'Departments (Web)',
      delay: '0.8s',
      desc: 'Dedicated workflows for Lab, Radiology, and Pharmacy synced in real time with patient records.',
    },
  ];

  return (
    <div className="container-fluid feature bg-light py-5">
      <div className="container py-5">
        <div
          className="text-center mx-auto pb-5 wow fadeInUp"
          data-wow-delay="0.2s"
          style={{ maxWidth: '800px' }}
        >
          <h4 className="text-uppercase text-primary">Our Features</h4>
          <h1 className="display-3 text-capitalize mb-3">
            One Ecosystem Across Mobile App &amp; Web Portal
          </h1>
        </div>
        <div className="row g-4">
          {features.map((f) => (
            <div
              key={f.title}
              className="col-md-6 col-lg-6 col-xl-3 wow fadeInUp"
              data-wow-delay={f.delay}
            >
              <div className="feature-item p-4">
                <div className="feature-icon mb-3">
                  <i className={`${f.icon} text-white fa-3x`}></i>
                </div>
                <Link to={`/feature/${f.slug}`} className="h4 mb-3">
                  {f.title}
                </Link>
                <p className="mb-3">{f.desc}</p>
                <Link to={`/feature/${f.slug}`} className="btn text-secondary">
                  Read More <i className="fa fa-angle-right"></i>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
