export default function TestimonialSection() {
  const testimonials = [
    {
      img: 'https://images.unsplash.com/photo-1531384441138-2736e62e0919?auto=format&fit=crop&w=200&q=80',
      name: 'Chidi Eze',
      profession: 'Patient & App User',
      quote:
        'Booking a doctor and paying through the Green app took less than two minutes. No long queues at the front desk.',
    },
    {
      img: 'https://images.unsplash.com/photo-1589156280159-27698a70f29e?auto=format&fit=crop&w=200&q=80',
      name: 'Dr. Amara Nwosu',
      profession: 'Chief Resident',
      quote:
        'Green unified our front desk, lab, and pharmacy into one smooth workflow. Patient wait times dropped immediately.',
    },
    {
      img: 'https://images.unsplash.com/photo-1506277886164-e25aa3f4ef7f?auto=format&fit=crop&w=200&q=80',
      name: 'James Miller',
      profession: 'Hospital Administrator',
      quote:
        'Tracking bed capacity and ambulance ride bookings in real time has transformed how we handle emergencies.',
    },
    {
      img: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?auto=format&fit=crop&w=200&q=80',
      name: 'Grace Kim',
      profession: 'Finance Lead',
      quote:
        'Billing and wallet settlements used to take hours. Now everything is transparent and instant.',
    },
  ];

  return (
    <div className="container-fluid testimonial py-5">
      <div className="container py-5">
        <div
          className="text-center mx-auto pb-5 wow fadeInUp"
          data-wow-delay="0.2s"
          style={{ maxWidth: '800px' }}
        >
          <h4 className="text-uppercase text-primary">Testimonials</h4>
          <h1 className="display-3 text-capitalize mb-3">
            Trusted By Patients &amp; Healthcare Teams
          </h1>
        </div>
        <div className="owl-carousel testimonial-carousel wow fadeInUp" data-wow-delay="0.3s">
          {testimonials.map((t, i) => (
            <div key={i} className="testimonial-item text-center p-4">
              <p>{t.quote}</p>
              <div className="d-flex justify-content-center mb-4">
                <img
                  src={t.img}
                  className="img-fluid border border-4 border-primary"
                  style={{ width: '100px', height: '100px', borderRadius: '50px', objectFit: 'cover' }}
                  alt={t.name}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="d-block">
                <h4 className="text-dark">{t.name}</h4>
                <p className="m-0 pb-3">{t.profession}</p>
                <div className="d-flex justify-content-center text-secondary">
                  <i className="fas fa-star"></i>
                  <i className="fas fa-star"></i>
                  <i className="fas fa-star"></i>
                  <i className="fas fa-star"></i>
                  <i className="fas fa-star"></i>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
