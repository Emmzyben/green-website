export default function FactCounterSection() {
  const counters = [
    { icon: 'fas fa-hospital', label: 'Partner Hospitals', value: '120', delay: '0.2s' },
    { icon: 'fas fa-user-md', label: 'Verified Doctors', value: '850', delay: '0.4s' },
    { icon: 'fas fa-users', label: 'App & Portal Users', value: '25000', delay: '0.6s' },
    { icon: 'fas fa-ambulance', label: 'Ambulance Rides', value: '4500', delay: '0.8s' },
  ];

  return (
    <div className="container-fluid counter py-5">
      <div className="container py-5">
        <div className="row g-5">
          {counters.map((c) => (
            <div
              key={c.label}
              className="col-md-6 col-lg-6 col-xl-3 wow fadeInUp"
              data-wow-delay={c.delay}
            >
              <div className="counter-item">
                <div className="counter-item-icon mx-auto">
                  <i className={`${c.icon} fa-3x text-white`}></i>
                </div>
                <h4 className="text-white my-4">{c.label}</h4>
                <div className="counter-counting">
                  <span className="text-white fs-2 fw-bold" data-toggle="counter-up">
                    {c.value}
                  </span>
                  <span className="h1 fw-bold text-white">+</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
