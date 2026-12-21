import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

const LANDING_STYLES = [
  'https://fonts.googleapis.com/css2?family=Open+Sans:ital,wdth,wght@0,75..100,300..800;1,75..100,300..800&family=Playfair+Display:ital,wght@0,400..900;1,400..900&display=swap',
  'https://use.fontawesome.com/releases/v5.15.4/css/all.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.4.1/font/bootstrap-icons.css',
  '/landing/css/bootstrap.min.css',
  '/landing/css/style.css',
];

interface AuthSplitLayoutProps {
  title: string;
  subtitle: string;
  imageUrl?: string;
  children: React.ReactNode;
}

export default function AuthSplitLayout({
  title,
  subtitle,
  imageUrl = '/landing/img/hero3.jpg',

  children,
}: AuthSplitLayoutProps) {
  useEffect(() => {
    const links: HTMLLinkElement[] = [];
    LANDING_STYLES.forEach((href) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.setAttribute('data-landing-style', 'true');
      document.head.appendChild(link);
      links.push(link);
    });

    return () => {
      links.forEach((l) => l.remove());
    };
  }, []);

  return (
    <div className="landing-root">
      <div className="container-fluid p-0">
        <div className="row g-0 min-vh-100">
          {/* Left Image Panel */}
          <div
            className="col-lg-5 d-none d-lg-flex position-relative flex-column justify-content-between p-5 text-white"
            style={{
              backgroundImage: `url('${imageUrl}')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center top',
            }}
          >
            <div
              className="position-absolute top-0 start-0 w-100 h-100"
              style={{ backgroundColor: 'rgba(6, 95, 70, 0.82)' }}
            />
            <div className="position-relative" style={{ zIndex: 1 }}>
              <Link to="/" className="d-inline-block bg-white rounded px-3 py-2 shadow-sm">
                <img src="/logo.png" alt="Green" style={{ maxHeight: '42px' }} />
              </Link>
            </div>
            <div className="position-relative my-auto" style={{ zIndex: 1, maxWidth: '460px' }}>
              <h1 className="display-5 text-white fw-bold mb-3">{title}</h1>
              <p className="fs-5 text-white-50 mb-0">{subtitle}</p>
            </div>
            <div className="position-relative" style={{ zIndex: 1 }}>
              <Link to="/" className="text-white text-decoration-none fw-bold">
                <i className="fas fa-arrow-left me-2"></i>Back to Home
              </Link>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="col-lg-7 d-flex align-items-center justify-content-center bg-light p-4 p-md-5">
            <div className="w-100" style={{ maxWidth: '560px' }}>
              <div className="bg-white rounded p-4 p-md-5 shadow-sm">{children}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
