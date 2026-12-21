import { Link } from 'react-router-dom';

export default function HeroCarousel() {
  return (
    <div className="carousel-header">
      <div id="carouselId" className="carousel slide" data-bs-ride="carousel">
        <ol className="carousel-indicators">
          <li data-bs-target="#carouselId" data-bs-slide-to="0" className="active"></li>
          <li data-bs-target="#carouselId" data-bs-slide-to="1"></li>
        </ol>
        <div className="carousel-inner" role="listbox">
          <div className="carousel-item active">
            <img
              src="/landing/img/hero1-optimized.jpg"
              className="img-fluid w-100"
              style={{ height: '650px', objectFit: 'cover', objectPosition: 'center 25%' }}
              alt="Green"
              fetchPriority="high"
              decoding="async"
            />
            <div className="carousel-caption-1">
              <div className="carousel-caption-1-content" style={{ maxWidth: '900px' }}>
                <h4
                  className="text-white text-uppercase fw-bold mb-4 fadeInLeft animated"
                  data-animation="fadeInLeft"
                  data-delay="1s"
                  style={{ animationDelay: '1s', letterSpacing: '3px' }}
                >
                  Mobile App &amp; Web Portal
                </h4>
                <h1
                  className="display-2 text-capitalize text-white mb-4 fadeInLeft animated"
                  data-animation="fadeInLeft"
                  data-delay="1.3s"
                  style={{ animationDelay: '1.3s' }}
                >
                  Smart Healthcare For Patients, Doctors &amp; Hospitals
                </h1>
                <p
                  className="mb-5 fs-5 text-white fadeInLeft animated"
                  data-animation="fadeInLeft"
                  data-delay="1.5s"
                  style={{ animationDelay: '1.5s' }}
                >
                  Book appointments, connect with verified doctors, book ambulance rides, and manage
                  hospital &amp; department operations—all from the Green mobile app and web
                  portal.
                </p>
                <div
                  className="carousel-caption-1-content-btn fadeInLeft animated"
                  data-animation="fadeInLeft"
                  data-delay="1.7s"
                  style={{ animationDelay: '1.7s' }}
                >
                  <Link
                    className="btn btn-primary rounded-pill flex-shrink-0 py-3 px-5 me-2"
                    to="/register"
                  >
                    Get Started
                  </Link>
                  <Link
                    className="btn btn-secondary rounded-pill flex-shrink-0 py-3 px-5 ms-2"
                    to="/contact"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>
            </div>
          </div>
          <div className="carousel-item">
            <img
              src="/landing/img/hero2.jpg"
              className="img-fluid w-100"
              style={{ height: '650px', objectFit: 'cover', objectPosition: 'center 25%' }}
              alt="Green"
              loading="lazy"
              decoding="async"
            />
            <div className="carousel-caption-2">
              <div className="carousel-caption-2-content" style={{ maxWidth: '900px' }}>
                <h4
                  className="text-white text-uppercase fw-bold mb-4 fadeInRight animated"
                  data-animation="fadeInRight"
                  data-delay="1s"
                  style={{ animationDelay: '1s', letterSpacing: '3px' }}
                >
                  24/7 Connected Care
                </h4>
                <h1
                  className="display-2 text-capitalize text-white mb-4 fadeInRight animated"
                  data-animation="fadeInRight"
                  data-delay="1.3s"
                  style={{ animationDelay: '1.3s' }}
                >
                  Care At Your Fingertips, Anytime, Anywhere
                </h1>
                <p
                  className="mb-5 fs-5 text-white fadeInRight animated"
                  data-animation="fadeInRight"
                  data-delay="1.5s"
                  style={{ animationDelay: '1.5s' }}
                >
                  Patients book care and ambulance rides via the mobile app, while hospitals,
                  doctors, and diagnostic departments manage schedules, admissions, and billing in
                  real time.
                </p>
                <div
                  className="carousel-caption-2-content-btn fadeInRight animated"
                  data-animation="fadeInRight"
                  data-delay="1.7s"
                  style={{ animationDelay: '1.7s' }}
                >
                  <Link
                    className="btn btn-primary rounded-pill flex-shrink-0 py-3 px-5 me-2"
                    to="/login"
                  >
                    Login to Portal
                  </Link>
                  <Link
                    className="btn btn-secondary rounded-pill flex-shrink-0 py-3 px-5 ms-2"
                    to="/about"
                  >
                    Learn More
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
        <button
          className="carousel-control-prev"
          type="button"
          data-bs-target="#carouselId"
          data-bs-slide="prev"
        >
          <span className="carousel-control-prev-icon btn btn-primary fadeInLeft animated" aria-hidden="true">
            <i className="fa fa-angle-left fa-3x"></i>
          </span>
          <span className="visually-hidden">Previous</span>
        </button>
        <button
          className="carousel-control-next"
          type="button"
          data-bs-target="#carouselId"
          data-bs-slide="next"
        >
          <span className="carousel-control-next-icon btn btn-primary fadeInRight animated" aria-hidden="true">
            <i className="fa fa-angle-right fa-3x"></i>
          </span>
          <span className="visually-hidden">Next</span>
        </button>
      </div>
    </div>
  );
}
