import { Link } from 'react-router-dom';

export default function AboutSection() {
  return (
    <div className="container-fluid about overflow-hidden py-5">
      <div className="container py-5">
        <div className="row g-5">
          <div className="col-xl-6 wow fadeInLeft" data-wow-delay="0.2s">
            <div className="about-img rounded h-100">
              <img
                src="https://images.pexels.com/photos/5452201/pexels-photo-5452201.jpeg?auto=compress&cs=tinysrgb&w=1600"
                className="img-fluid rounded h-100 w-100"
                style={{ objectFit: 'cover' }}
                alt="About Green"
                loading="lazy"
                decoding="async"
              />
              <div className="about-exp">
                <span>Mobile App &amp; Web Portal</span>
              </div>
            </div>
          </div>
          <div className="col-xl-6 wow fadeInRight" data-wow-delay="0.2s">
            <div className="about-item">
              <h4 className="text-primary text-uppercase">About Us</h4>
              <h1 className="display-3 mb-3">
                Connecting Patients, Doctors &amp; Hospitals Seamlessly.
              </h1>
              <p className="mb-4">
                Green bridges the gap between patients on mobile and care teams on the web.
                From booking a consultation or ambulance ride on your phone to coordinating
                admissions, lab diagnostics, radiology, pharmacy, and billing at the hospital,
                everything works together in real time.
              </p>
              <div className="bg-light rounded p-4 mb-4">
                <div className="row">
                  <div className="col-12">
                    <div className="d-flex">
                      <div className="pe-4">
                        <div
                          className="rounded-circle bg-primary d-flex align-items-center justify-content-center"
                          style={{ width: '80px', height: '80px' }}
                        >
                          <i className="fas fa-mobile-alt text-white fa-2x"></i>
                        </div>
                      </div>
                      <div className="">
                        <a href="#download-app" className="h4 d-inline-block mb-3">
                          Mobile App (Patients &amp; Ambulances)
                        </a>
                        <p className="mb-0">
                          Patients book consultations and ambulance rides, while ambulance operators
                          register and accept ride bookings on the go.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-light rounded p-4 mb-4">
                <div className="row">
                  <div className="col-12">
                    <div className="d-flex">
                      <div className="pe-4">
                        <div
                          className="rounded-circle bg-primary d-flex align-items-center justify-content-center"
                          style={{ width: '80px', height: '80px' }}
                        >
                          <i className="fas fa-hospital-alt text-white fa-2x"></i>
                        </div>
                      </div>
                      <div className="">
                        <Link to="/login" className="h4 d-inline-block mb-3">
                          Web Portal (Hospitals, Doctors &amp; Departments)
                        </Link>
                        <p className="mb-0">
                          Unified web dashboards for hospital operations, doctor schedules, and Lab,
                          Radiology, and Pharmacy workflows.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <Link to="/about" className="btn btn-secondary rounded-pill py-3 px-5">
                Read More
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
