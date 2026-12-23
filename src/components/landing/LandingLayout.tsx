import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const LANDING_STYLES = [
  'https://fonts.googleapis.com/css2?family=Open+Sans:ital,wdth,wght@0,75..100,300..800;1,75..100,300..800&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap',
  'https://use.fontawesome.com/releases/v5.15.4/css/all.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.4.1/font/bootstrap-icons.css',
  '/landing/lib/animate/animate.min.css',
  '/landing/lib/owlcarousel/assets/owl.carousel.min.css',
  '/landing/css/bootstrap.min.css',
  '/landing/css/style.css',
];

const LANDING_SCRIPTS = [
  'https://ajax.googleapis.com/ajax/libs/jquery/3.6.4/jquery.min.js',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.0.0/dist/js/bootstrap.bundle.min.js',
  '/landing/lib/wow/wow.min.js',
  '/landing/lib/easing/easing.min.js',
  '/landing/lib/waypoints/waypoints.min.js',
  '/landing/lib/counterup/counterup.min.js',
  '/landing/lib/owlcarousel/owl.carousel.min.js',
];

declare global {
  interface Window {
    $?: any;
    jQuery?: any;
    WOW?: any;
  }
}

function loadLandingScript(src: string): Promise<void> {
  return new Promise((resolve) => {
    const existing = document.querySelector(`script[data-landing-src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    // Keep dependency execution in array order while allowing downloads to overlap.
    script.async = false;
    script.setAttribute('data-landing-src', src);
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });
}

interface LandingLayoutProps {
  children: React.ReactNode;
  hero?: React.ReactNode;
}

export default function LandingLayout({ children, hero }: LandingLayoutProps) {
  const location = useLocation();
  const [landingStylesReady, setLandingStylesReady] = useState(false);

  // Keep the landing page hidden until every landing stylesheet has loaded.
  useEffect(() => {
    const links: HTMLLinkElement[] = [];
    let cancelled = false;

    const stylesPromise = Promise.all(LANDING_STYLES.map((href) => new Promise<void>((resolve) => {
      const existing = document.querySelector<HTMLLinkElement>(
        `link[data-landing-style="true"][href="${href}"]`
      );
      if (existing) {
        if (existing.sheet) resolve();
        else {
          existing.addEventListener('load', () => resolve(), { once: true });
          existing.addEventListener('error', () => resolve(), { once: true });
        }
        return;
      }

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute('data-landing-style', 'true');
      link.addEventListener('load', () => resolve(), { once: true });
      link.addEventListener('error', () => resolve(), { once: true });
      document.head.appendChild(link);
      links.push(link);
    })));

    const fallbackTimer = window.setTimeout(() => {
      if (cancelled) return;
      document.getElementById('green-app-loader')?.remove();
      const root = document.getElementById('root');
      if (root) root.style.visibility = 'visible';
      setLandingStylesReady(true);
    }, 8000);

    stylesPromise.then(() => {
      window.clearTimeout(fallbackTimer);
      if (cancelled) return;
      document.getElementById('green-app-loader')?.remove();
      const root = document.getElementById('root');
      if (root) root.style.visibility = 'visible';
      setLandingStylesReady(true);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      // Landing styles remain loaded across landing-page navigation.
      void links;
    };
  }, []);

  // Load JS libraries once and re-init plugins on route change
  useEffect(() => {
    let cancelled = false;

    (async () => {
      await Promise.all(LANDING_SCRIPTS.map(loadLandingScript));
      if (cancelled) return;

      // Initialize WOW.js
      if (window.WOW) {
        new window.WOW().init();
      }

      const $ = window.jQuery || window.$;
      if ($) {
        // Testimonial carousel
        const $carousel = $('.testimonial-carousel');
        if ($carousel.length && typeof $carousel.owlCarousel === 'function') {
          if ($carousel.hasClass('owl-loaded')) {
            $carousel.trigger('destroy.owl.carousel');
          }
          $carousel.owlCarousel({
            autoplay: true,
            smartSpeed: 1500,
            center: false,
            dots: true,
            loop: true,
            margin: 25,
            nav: true,
            navText: [
              '<i class="fa fa-angle-right"></i>',
              '<i class="fa fa-angle-left"></i>',
            ],
            responsiveClass: true,
            responsive: {
              0: { items: 1 },
              576: { items: 1 },
              768: { items: 1 },
              992: { items: 2 },
              1200: { items: 2 },
            },
          });
        }

        // Facts counter
        const $counters = $('[data-toggle="counter-up"]');
        if ($counters.length && typeof $counters.counterUp === 'function') {
          $counters.counterUp({
            delay: 5,
            time: 2000,
          });
        }
      }
    })();

    const onScroll = () => {
      const $ = window.jQuery || window.$;
      if (!$) return;
      if (window.scrollY > 45) {
        $('.navbar').addClass('sticky-top shadow-sm');
      } else {
        $('.navbar').removeClass('sticky-top shadow-sm');
      }
      if (window.scrollY > 300) {
        $('.back-to-top').fadeIn('slow');
      } else {
        $('.back-to-top').fadeOut('slow');
      }
    };

    window.addEventListener('scroll', onScroll);
    window.scrollTo(0, 0);

    return () => {
      cancelled = true;
      window.removeEventListener('scroll', onScroll);
    };
  }, [location.pathname]);

  const handleBackToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isActive = (path: string) =>
    location.pathname === path ? 'nav-item nav-link active' : 'nav-item nav-link';

  return (
    <>
      {!landingStylesReady && (
        <div id="green-route-loader" aria-label="Loading page">
          <img src="/logo.png" alt="Green" />
        </div>
      )}
      <div
        className="landing-root"
        style={{ visibility: landingStylesReady ? 'visible' : 'hidden' }}
      >
      {/* Navbar & Hero Start */}
      <div className="container-fluid position-relative p-0">
        <nav className="navbar navbar-expand-lg navbar-light px-4 px-lg-5 py-3 py-lg-0">
          <Link to="/" className="navbar-brand p-0">
            <img src="/logo.png" alt="Green" style={{ maxHeight: '45px' }} />
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarCollapse"
          >
            <span className="fa fa-bars"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarCollapse">
            <div className="navbar-nav ms-auto py-0">
              <Link to="/" className={isActive('/')}>
                Home
              </Link>
              <Link to="/about" className={isActive('/about')}>
                About
              </Link>
              <Link to="/feature" className={isActive('/feature')}>
                Feature
              </Link>
              <Link to="/testimonial" className={isActive('/testimonial')}>
                Testimonial
              </Link>
              <Link to="/contact" className={isActive('/contact')}>
                Contact
              </Link>
            </div>


            <Link
              to="/login"
              className="btn btn-primary rounded-pill d-inline-flex flex-shrink-0 py-2 px-4 me-2"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="btn btn-secondary rounded-pill d-inline-flex flex-shrink-0 py-2 px-4"
            >
              Get Started
            </Link>
          </div>
        </nav>

        {hero}
      </div>
      {/* Navbar & Hero End */}



      {children}

      {/* Footer Start */}
      <div className="container-fluid footer py-5 wow fadeIn" data-wow-delay="0.2s">
        <div className="container py-5">

          <div className="row g-5">
            <div className="col-md-6 col-lg-6 col-xl-3">
              <div className="footer-item d-flex flex-column">
                <div className="footer-item">
                  <div style={{ backgroundColor: 'white', padding: "10px", borderRadius: "10px", width: "fit-content", marginBottom: "10px" }}>
                    <img src="/logo.png" alt="Green" style={{ maxHeight: '45px' }} />

                  </div>
                  <p className="mb-3">
                    Unified Patient Mobile App &amp; Doctor, Hospital, and Diagnostic Web Portal.
                  </p>
                </div>

              </div>
            </div>
            <div className="col-md-6 col-lg-6 col-xl-3">
              <div className="footer-item d-flex flex-column">
                <h4 className="text-white mb-4">Quick Links</h4>
                <Link to="/about">
                  <i className="fas fa-angle-right me-2"></i> About Us
                </Link>
                <Link to="/feature">
                  <i className="fas fa-angle-right me-2"></i> Features
                </Link>
                <Link to="/testimonial">
                  <i className="fas fa-angle-right me-2"></i> Testimonials
                </Link>
                <Link to="/contact">
                  <i className="fas fa-angle-right me-2"></i> Contact Us
                </Link>
                <Link to="/login">
                  <i className="fas fa-angle-right me-2"></i> Portal Login
                </Link>
                <Link to="/register">
                  <i className="fas fa-angle-right me-2"></i> Get Started
                </Link>
              </div>
            </div>

            <div className="col-md-6 col-lg-6 col-xl-3">
              <div className="footer-item d-flex flex-column">
                <h4 className="text-white mb-4">Contact Info</h4>
                <a href="#!">
                  <i className="fa fa-map-marker-alt me-2"></i> House 7 uka ezenwe close, off 14 road, 2nd avenue Gwarimpa Abuja.
                </a>
                <a href="mailto:support@fmclgreen.com">
                  <i className="fas fa-envelope me-2"></i> support@fmclgreen.com
                </a>
                <a href="tel:08068976364" className="mb-3">
                  <i className="fas fa-phone me-2"></i> 08068976364
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Footer End */}

      {/* Copyright Start */}
      <div className="container-fluid copyright py-4">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-md-6 text-center text-md-start mb-md-0">
              <span className="text-body">
                <Link to="/" className="border-bottom text-white">
                  <i className="fas fa-copyright text-light me-2"></i>2026 Green
                </Link>
                , All right reserved.
              </span>
            </div>

          </div>
        </div>
      </div>
      {/* Copyright End */}

      {/* Back to Top */}
      <a
        href="#top"
        onClick={handleBackToTop}
        className="btn btn-secondary btn-lg-square rounded-circle back-to-top"
      >
        <i className="fa fa-arrow-up"></i>
      </a>
      </div>
    </>
  );
}
