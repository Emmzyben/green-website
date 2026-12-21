import LandingLayout from '../../components/landing/LandingLayout';
import PageHeader from '../../components/landing/PageHeader';

export default function ContactPage() {
  return (
    <LandingLayout hero={<PageHeader title="Contact Us" breadcrumb="Contact" />}>
      <div className="container-fluid contact bg-light py-5">
        <div className="container py-5">
          <div className="row justify-content-center">
            <div className="col-lg-8 wow fadeInUp" data-wow-delay="0.2s">
              <div className="row g-4">
                <div className="col-12">
                  <div className="d-inline-flex rounded bg-white w-100 p-4 shadow-sm">
                    <i className="fas fa-map-marker-alt fa-2x text-secondary me-4"></i>
                    <div>
                      <h4>Address</h4>
                      <p className="mb-0">House 7 uka ezenwe close, off 14 road, 2nd avenue Gwarimpa Abuja.</p>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-inline-flex rounded bg-white w-100 p-4 shadow-sm">
                    <i className="fas fa-envelope fa-2x text-secondary me-4"></i>
                    <div>
                      <h4>Mail Us</h4>
                      <p className="mb-0">support@fmclgreen.com</p>
                    </div>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="d-inline-flex rounded bg-white w-100 p-4 shadow-sm">
                    <i className="fa fa-phone-alt fa-2x text-secondary me-4"></i>
                    <div>
                      <h4>Telephone</h4>
                      <p className="mb-0">08068976364</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </LandingLayout>
  );
}
