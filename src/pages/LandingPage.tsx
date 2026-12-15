import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Stethoscope,
  Ambulance,
  CalendarCheck,
  BedDouble,
  FileText,
  Smartphone,
  MapPin,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Heart,
  Wrench,
  Bell,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  ScanLine,
  Pill,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const HERO_SLIDES = [
  {
    image: '/login-bg.jpg',
    badge: 'For Hospitals & Clinics',
    title: 'Keep your reception, wards, and doctors on the same page.',
    subtitle:
      'Green gives your hospital one place to manage patient check-ins, bed space, admissions, and visiting doctors.',
  },
  {
    image: '/hero-departments.jpg',
    badge: 'Lab, Radiology & Pharmacy',
    title: 'Connect every department without paper slips.',
    subtitle:
      'When a doctor orders a test, scan, or prescription, the right department gets it immediately and the patient bill is ready.',
  },
  {
    image: '/hero-ambulance.jpg',
    badge: 'Emergency & Mobile App',
    title: 'Know when an ambulance is on the way to your gate.',
    subtitle:
      'Patients book visits and request ambulances from their phones, while your emergency team prepares a bed before they arrive.',
  },
];

function RevealOnScroll({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const dashboardPath =
    user?.role === 'admin' || user?.role === 'subadmin'
      ? '/admin'
      : user?.role === 'provider'
        ? '/hospital'
        : user?.role === 'doctor'
          ? '/doctor'
          : null;

  return (
    <div className="min-h-screen bg-transparent text-slate-900">
      {/* ── Top Navbar ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-8">
          <Link to="/" className="flex items-center">
            <img
              src="/logo.png"
              alt="Green"
              className="h-11 w-auto object-contain"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#roles" className="hover:text-[#00A86B] transition-colors">
              Who it&apos;s for
            </a>
            <a href="#hospitals" className="hover:text-[#00A86B] transition-colors">
              Hospitals
            </a>
            <a href="#doctors" className="hover:text-[#00A86B] transition-colors">
              Doctors
            </a>
            <a href="#mobile" className="hover:text-[#00A86B] transition-colors">
              Patients &amp; Ambulances
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {dashboardPath ? (
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] transition-colors"
              >
                Open Dashboard <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] transition-colors"
                >
                  Get Started <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero Section (Full-Bleed Sliding Background) ─────────────────── */}
      <section className="relative h-[560px] sm:h-[620px] overflow-hidden bg-slate-900">
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.title}
            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${idx === slideIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/65 to-slate-900/35" />
          </div>
        ))}

        <div className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-4 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-sm sm:text-base font-extrabold uppercase tracking-[0.18em] text-emerald-300">
              {currentSlide.badge}
            </p>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-[1.12]">
              {currentSlide.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-200 max-w-xl">
              {currentSlide.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={dashboardPath || '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-6 py-3.5 text-sm font-bold text-white shadow-lg hover:bg-[#008F5B] transition-colors"
              >
                {dashboardPath ? 'Go to Your Dashboard' : 'Register Hospital or Doctor'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20 transition-colors"
              >
                Sign in to Portal
              </Link>
            </div>
          </div>
        </div>

        {/* Slide Controls */}
        <button
          type="button"
          onClick={() => setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous slide"
          className="absolute left-4 top-1/2 z-20 -translate-y-1/2 hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
          aria-label="Next slide"
          className="absolute right-4 top-1/2 z-20 -translate-y-1/2 hidden sm:flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white hover:bg-black/55 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Slide Dots */}
        <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.title}
              type="button"
              onClick={() => setSlideIdx(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${idx === slideIdx ? 'w-8 bg-[#00A86B]' : 'w-2.5 bg-white/50 hover:bg-white/80'
                }`}
            />
          ))}
        </div>
      </section>

      {/* ── 4-Role Overview ────────────────────────────────────────────────── */}
      <section id="roles" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#00A86B]">
            Who uses Green
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Built for everyone involved in patient care
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Building2,
              role: 'Hospitals & Clinics',
              where: 'Web + Mobile',
              desc: 'Manage wards, bed space, patient admissions, lab and pharmacy departments, and emergency arrivals.',
            },
            {
              icon: Stethoscope,
              role: 'Doctors',
              where: 'Web + Mobile',
              desc: 'Work across multiple hospitals, see patient history, write visit notes, and send orders to lab or pharmacy.',
            },
            {
              icon: Smartphone,
              role: 'Patients',
              where: 'Mobile App',
              desc: 'Find nearby hospitals, labs, and pharmacies, book appointments, view your medical records, and call an ambulance.',
            },
            {
              icon: Ambulance,
              role: 'Ambulance Units',
              where: 'Mobile App',
              desc: 'Receive nearby emergency requests, follow GPS directions to the patient, and alert the hospital on arrival.',
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealOnScroll
                key={item.role}
                delay={idx * 75}
                className="rounded-2xl border border-slate-200 bg-white/85 backdrop-blur-md p-6 hover:-translate-y-1.5 hover:shadow-lg transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A86B]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {item.where}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{item.role}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* ── Hospital Features ──────────────────────────────────────────────── */}
      <section id="hospitals" className="relative overflow-hidden border-y border-slate-800 bg-slate-900 text-white">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: "url('/hero-departments.jpg')" }}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Hospital Web Portal
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-white">
                Everything your hospital needs day to day
              </h2>
            </div>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-400 hover:text-emerald-300"
            >
              Register your hospital <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: BedDouble,
                title: 'Wards, Beds & Admissions',
                desc: 'See which beds are free or occupied, admit patients to the right ward, and record discharges clearly.',
              },
              {
                icon: Wrench,
                title: 'Equipment & Staff on Duty',
                desc: 'Keep track of working hospital equipment and know which doctors and staff are available on shift.',
              },
              {
                icon: CalendarCheck,
                title: 'Fast Front-Desk Check-In',
                desc: 'Check in arriving patients in seconds so their doctor knows they are waiting.',
              },
              {
                icon: ShieldCheck,
                title: 'Green ID (GRN) Patient Records',
                desc: 'Every patient gets a Green ID so their medical history stays with them across visits.',
              },
              {
                icon: Ambulance,
                title: 'Live Ambulance & ER Alerts',
                desc: 'Track ambulances heading to your hospital so your emergency team is ready at the door.',
              },
              {
                icon: Stethoscope,
                title: 'Visiting & Resident Doctors',
                desc: 'Manage your hospital doctors, their clinic days, and their consultation schedules in one place.',
              },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <RevealOnScroll
                  key={f.title}
                  delay={idx * 65}
                  className="rounded-2xl border border-slate-700/80 bg-slate-800/80 backdrop-blur-md p-6 hover:-translate-y-1.5 hover:border-emerald-400/50 hover:shadow-xl transition-all duration-300"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{f.desc}</p>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Hospital Departments ───────────────────────────────────────────── */}
      <section className="border-b border-slate-200/70 bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 py-18 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#00A86B]">
              Hospital Departments
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">
              Separate dashboards for Lab, Radiology, Pharmacy, and Billing
            </h2>
            <p className="mt-2 text-base text-slate-600">
              Each department gets its own staff login from the hospital admin, so requests from doctors go straight to the right team.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: FlaskConical,
                image: '/hero-departments.jpg',
                title: 'Laboratory',
                desc: 'See pending lab requests from doctors, enter test values and ranges, and print lab reports.',
              },
              {
                icon: ScanLine,
                image: '/dept-radiology.jpg',
                title: 'Radiology',
                desc: 'Review scan requests, record film usage, write radiology findings, and print reports.',
              },
              {
                icon: Pill,
                image: '/dept-pharmacy.jpg',
                title: 'Pharmacy',
                desc: 'View prescriptions sent from consultation rooms, dispense drugs, and update quantities.',
              },
              {
                icon: Receipt,
                image: '/dept-billing.jpg',
                title: 'Billing & Subadmins',
                desc: 'Every service request creates a patient bill automatically, ready for payment at the hospital desk.',
              },
            ].map((dept, idx) => {
              const Icon = dept.icon;
              return (
                <RevealOnScroll
                  key={dept.title}
                  delay={idx * 75}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 backdrop-blur-md hover:-translate-y-1.5 hover:shadow-lg transition-all duration-300"
                >
                  <img
                    src={dept.image}
                    alt={dept.title}
                    className="h-52 w-full object-cover"
                  />
                  <div className="p-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A86B]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3 text-base font-extrabold text-slate-900">{dept.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{dept.desc}</p>
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Doctor Features ────────────────────────────────────────────────── */}
      <section id="doctors" className="mx-auto max-w-7xl px-4 py-20 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#00A86B]">
              Doctor Web Portal
            </span>
            <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
              Made for busy doctors
            </h2>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#00A86B] hover:text-[#008F5B]"
          >
            Join as a doctor <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: CheckCircle2,
              title: 'Checked-In Patient Queue',
              desc: 'View patients the hospital front desk has checked in for you, filtered by in-person or telemedicine visits.',
            },
            {
              icon: FileText,
              title: 'Visit Notes & Admission Requests',
              desc: 'End a consultation by saving diagnosis, treatment plan, prescription, and follow-up date—or flag the patient for admission.',
            },
            {
              icon: Clock,
              title: 'Schedules & Hospital Links',
              desc: 'Work across multiple hospitals, accept hospital invitations, and set your available consultation hours per hospital.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A86B]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-extrabold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Patient & Ambulance Mobile App ─────────────────────────────────── */}
      <section id="mobile" className="mx-auto max-w-7xl px-4 pb-20 sm:px-8">
        <div className="rounded-3xl border border-[#A7F3D0] bg-[#ECFDF5] p-8 sm:p-10">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#065F46]">
                Green Mobile App
              </span>
              <h3 className="mt-2 text-2xl font-extrabold text-slate-900">
                What patients and ambulance crews do on mobile
              </h3>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                Patients and ambulance drivers use the Green mobile app, which connects directly to
                the hospitals and doctors on this portal.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/login"
                className="rounded-xl border border-[#00A86B] bg-white px-5 py-3 text-xs font-bold text-[#065F46] hover:bg-emerald-50"
              >
                Doctor / Hospital Sign in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-5 py-3 text-xs font-bold text-white hover:bg-[#008F5B]"
              >
                Create Portal Account <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: MapPin,
                title: 'Find Nearby Care',
                desc: 'Browse hospitals, clinics, labs, and pharmacies sorted by distance.',
              },
              {
                icon: Heart,
                title: 'Favourites & Reviews',
                desc: 'Save favourite hospitals, book doctor visits, and leave hospital ratings.',
              },
              {
                icon: Ambulance,
                title: 'Emergency SOS & Tracking',
                desc: 'Request an ambulance, see driver & vehicle photos, track arrival live, and rate the trip.',
              },
              {
                icon: Bell,
                title: 'Medical Records & Alerts',
                desc: 'Read saved consultation notes, prescriptions, and admission summaries anytime.',
              },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.title}
                  className="rounded-2xl border border-[#A7F3D0] bg-white/90 p-4"
                >
                  <Icon className="h-4.5 w-4.5 text-[#00A86B] mb-2" />
                  <p className="text-xs font-extrabold text-slate-900">{m.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{m.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Prominent Bottom CTA Banner ────────────────────────────────────── */}
      <section className="bg-[#065F46] text-white">
        <div className="mx-auto max-w-7xl px-4 py-18 sm:px-8 flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              Ready to set up your hospital or doctor account?
            </h2>
            <p className="mt-2 text-sm text-emerald-100/85">
              Create your account in a few minutes or sign in to an existing workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-[#065F46] hover:bg-emerald-50"
            >
              Register Hospital or Doctor <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/20"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────────── */}
      <footer
        className="relative bg-slate-900 text-slate-200 bg-cover bg-center"
        style={{ backgroundImage: "url('/login-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-slate-950/88" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-18 sm:px-8">
          <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <img
                src="/logo.png"
                alt="Green"
                className="h-10 w-auto rounded-lg bg-white/95 px-2.5 py-1 object-contain"
              />
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Connecting hospitals, doctors, departments, patients, and ambulance teams on one platform.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Platform</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li><a href="#roles" className="hover:text-[#00A86B] transition-colors">Who it&apos;s for</a></li>
                <li><a href="#hospitals" className="hover:text-[#00A86B] transition-colors">Hospitals</a></li>
                <li><a href="#doctors" className="hover:text-[#00A86B] transition-colors">Doctors</a></li>
                <li><a href="#mobile" className="hover:text-[#00A86B] transition-colors">Patients &amp; Ambulances</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Portals</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li><Link to="/login" className="hover:text-[#00A86B] transition-colors">Hospital &amp; Doctor Login</Link></li>
                <li><Link to="/register" className="hover:text-[#00A86B] transition-colors">Register Facility</Link></li>
                <li><Link to="/login" className="hover:text-[#00A86B] transition-colors">Department Staff Login</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">Contact</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li>support@greenhealth.ng</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 border-t border-white/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
            <p>&copy; {new Date().getFullYear()} Green Health. All rights reserved.</p>
            <p>Doctor, Hospital &amp; Department Web Portal</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
