export default function ServiceSection() {
  const leftServices = [
    {
      icon: 'fas fa-hand-holding-water',
      title: 'Residential Waters',
      desc: 'Lorem, ipsum dolor sit amet consectetur adipisicing elit. Amet vel beatae quisquam.',
      delay: '0.2s',
    },
    {
      icon: 'fas fa-dumpster-fire',
      title: 'Commercial Waters',
      desc: 'Lorem, ipsum dolor sit amet consectetur adipisicing elit. Amet vel beatae quisquam.',
      delay: '0.4s',
    },
    {
      icon: 'fas fa-filter',
      title: 'Filtration Plants',
      desc: 'Lorem, ipsum dolor sit amet consectetur adipisicing elit. Amet vel beatae quisquam.',
      delay: '0.6s',
    },
  ];

  const rightServices = [
    {
      icon: 'fas fa-assistive-listening-systems',
      title: 'Water Softening',
      desc: 'Lorem, ipsum dolor sit amet consectetur adipisicing elit. Amet vel beatae quisquam.',
      delay: '0.2s',
    },
    {
      icon: 'fas fa-recycle',
      title: 'Market Research',
      desc: 'Lorem, ipsum dolor sit amet consectetur adipisicing elit. Amet vel beatae quisquam.',
      delay: '0.4s',
    },
    {
      icon: 'fas fa-project-diagram',
      title: 'Project Planning',
      desc: 'Lorem, ipsum dolor sit amet consectetur adipisicing elit. Amet vel beatae quisquam.',
      delay: '0.6s',
    },
  ];

  return (
    <div className="container-fluid service bg-light overflow-hidden py-5">
      <div className="container py-5">
        <div
          className="text-center mx-auto pb-5 wow fadeInUp"
          data-wow-delay="0.2s"
          style={{ maxWidth: '800px' }}
        >
          <h4 className="text-uppercase text-primary">Our Service</h4>
          <h1 className="display-3 text-capitalize mb-3">Protect Your Family with Best Water</h1>
        </div>
        <div className="row gx-0 gy-4 align-items-center">
          <div className="col-lg-6 col-xl-4 wow fadeInLeft" data-wow-delay="0.2s">
            {leftServices.map((s, idx) => (
              <div
                key={s.title}
                className={`service-item rounded p-4${idx < leftServices.length - 1 ? ' mb-4' : ''}`}
              >
                <div className="row">
                  <div className="col-12">
                    <div className="d-flex">
                      <div className="service-content text-end">
                        <a href="#!" className="h4 d-inline-block mb-3">
                          {s.title}
                        </a>
                        <p className="mb-0">{s.desc}</p>
                      </div>
                      <div className="ps-4">
                        <div className="service-btn">
                          <i className={`${s.icon} text-white fa-2x`}></i>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="col-lg-6 col-xl-4 wow fadeInUp" data-wow-delay="0.3s">
            <div className="bg-transparent">
              <img src="/landing/img/water.png" className="img-fluid w-100" alt="Water" />
            </div>
          </div>
          <div className="col-lg-6 col-xl-4 wow fadeInRight" data-wow-delay="0.2s">
            {rightServices.map((s, idx) => (
              <div
                key={s.title}
                className={`service-item rounded p-4${idx < rightServices.length - 1 ? ' mb-4' : ''}`}
              >
                <div className="row">
                  <div className="col-12">
                    <div className="d-flex">
                      <div className="pe-4">
                        <div className="service-btn">
                          <i className={`${s.icon} text-white fa-2x`}></i>
                        </div>
                      </div>
                      <div className="service-content">
                        <a href="#!" className="h4 d-inline-block mb-3">
                          {s.title}
                        </a>
                        <p className="mb-0">{s.desc}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
