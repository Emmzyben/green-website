export default function MobileAppSection() {
  return (
    <div id="download-app" className="container-fluid bg-light py-5">
      <div className="container py-5">
        <div className="row g-5 align-items-center">
          <div className="col-lg-6 wow fadeInLeft" data-wow-delay="0.2s">
            <img
              src="/landing/img/nurse-optimized.jpg"
              className="img-fluid rounded w-100"
              style={{ objectFit: 'cover', maxHeight: '450px' }}
              alt="Green Mobile App"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="col-lg-6 wow fadeInRight" data-wow-delay="0.2s">
            <h4 className="text-uppercase text-primary">Get The Mobile App</h4>
            <h1 className="display-3 text-capitalize mb-3">Download The Green App</h1>
            <p className="mb-4">
              Access the <strong>Patient Dashboard</strong> to book doctors and ambulance rides, or
              switch to the <strong>Ambulance Dashboard</strong> to register your vehicle and accept
              ride bookings—all in one mobile app.
            </p>
            <div className="d-flex flex-wrap gap-3">
              <a
                href="#download-android"
                className="btn btn-primary rounded-pill py-3 px-5 d-inline-flex align-items-center"
              >
                <i className="fab fa-google-play me-2 fa-lg"></i> Download for Android
              </a>
              <a
                href="#download-ios"
                className="btn btn-secondary rounded-pill py-3 px-5 d-inline-flex align-items-center"
              >
                <i className="fab fa-apple me-2 fa-lg"></i> Download for iOS
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
