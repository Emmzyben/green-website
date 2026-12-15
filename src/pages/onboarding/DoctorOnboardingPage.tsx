import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

type Facility = {
  user_id: number;
  facility_name: string;
  facility_type?: string;
  city?: string | null;
  state?: string | null;
};

const specialties = [
  'General Practice / Family Medicine',
  'Internal Medicine',
  'Pediatrics',
  'Obstetrics & Gynecology (OB/GYN)',
  'Cardiology',
  'General Surgery',
  'Orthopedic Surgery',
  'Neurology',
  'Dermatology',
  'Psychiatry & Behavioral Health',
  'Ophthalmology',
  'ENT (Otolaryngology)',
  'Anesthesiology',
  'Emergency Medicine',
  'Radiology',
  'Pathology',
  'Urology',
  'Oncology',
  'Nephrology',
  'Gastroenterology',
  'Pulmonology',
  'Other / Custom Specialty',
];

const fieldClassName =
  'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#00A86B] focus:outline-none';
const labelClassName = 'block text-xs font-bold text-slate-700 mb-1.5';

export default function DoctorOnboardingPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [fullName, setFullName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [customSpecialty, setCustomSpecialty] = useState('');
  const [department, setDepartment] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [providerUserId, setProviderUserId] = useState('');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loadingFacilities, setLoadingFacilities] = useState(true);
  const [facilityError, setFacilityError] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/doctors/facilities')
      .then((res) => {
        if (active && res.data?.success) setFacilities(res.data.data || []);
      })
      .catch((err) => {
        if (active) {
          setFacilityError(err?.response?.data?.message || 'Failed to load approved hospitals.');
        }
      })
      .finally(() => {
        if (active) setLoadingFacilities(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveSpecialty =
      specialty === 'Other / Custom Specialty' ? customSpecialty.trim() : specialty.trim();
    if (!fullName.trim() || !effectiveSpecialty || !licenseNumber.trim() || !providerUserId) {
      setError('Full name, specialty, medical license, and affiliated facility are required.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await api.post('/doctors/onboarding', {
        providerUserId: Number(providerUserId),
        fullName: fullName.trim(),
        specialty: effectiveSpecialty,
        department: department.trim() || undefined,
        licenseNumber: licenseNumber.trim(),
        phone: phone.trim() || undefined,
      });
      await refreshUser();
      navigate('/doctor');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not complete doctor onboarding.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Left green brand panel */}
      <div
        className="hidden lg:flex lg:w-5/12 lg:sticky lg:top-0 lg:h-screen flex-col justify-between p-12 text-white relative overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: "url('/login-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#064E3B]/92 via-[#065F46]/82 to-[#047857]/78" />
        <div className="relative z-10 flex items-center">
          <img
            src="/logo.png"
            alt="Green"
            className="h-12 w-auto rounded-xl object-contain bg-white/95 px-2.5 py-1.5 shadow-md"
          />
        </div>
        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Set up your doctor profile.
          </h1>
          <p className="mt-4 text-emerald-50/90 text-sm leading-relaxed">
            Connect with an approved hospital or clinic, add your medical specialty,
            and start seeing patients.
          </p>
        </div>
        <p className="relative z-10 text-xs text-emerald-100/75">
          Need help? Contact support@greenhealth.ng
        </p>
      </div>

      {/* Right onboarding form */}
      <div className="flex-1 flex items-center justify-center py-10 px-4 sm:px-8">
        <div className="w-full max-w-xl rounded-2xl border border-white/70 bg-white/80 backdrop-blur-xl p-8 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <a href="/" className="text-xs font-bold text-slate-500 hover:text-[#00A86B]">
              &larr; Back to Home
            </a>
            <a href="/login" className="text-xs font-bold text-[#00A86B] hover:text-[#008F5B]">
              Back to Login &rarr;
            </a>
          </div>
          <div className="flex flex-col items-center text-center gap-3 mb-6">
            <img src="/logo.png" alt="Green" className="h-11 w-auto rounded-xl object-contain" />
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Doctor Onboarding</h2>
              <p className="mt-1 text-xs text-slate-500">
                Set up your medical practice and connect to an approved healthcare facility.
              </p>
            </div>
          </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className={labelClassName}>Affiliated Hospital / Medical Facility *</label>
            <select
              value={providerUserId}
              onChange={(e) => setProviderUserId(e.target.value)}
              required
              disabled={loadingFacilities || !!facilityError}
              className={fieldClassName}
            >
              <option value="">
                {loadingFacilities ? 'Loading facilities...' : 'Select an approved facility'}
              </option>
              {facilities.map((facility) => (
                <option key={facility.user_id} value={facility.user_id}>
                  {[facility.facility_name, facility.facility_type, facility.city, facility.state]
                    .filter(Boolean)
                    .join(' - ')}
                </option>
              ))}
            </select>
            {facilityError && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{facilityError}</p>}
            {!loadingFacilities && !facilityError && facilities.length === 0 && (
              <p className="mt-2 text-xs text-slate-500">No approved facilities are available currently.</p>
            )}
          </div>

          <div>
            <label className={labelClassName}>Full Name *</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Dr. Adaora Nwosu"
              required
              className={fieldClassName}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClassName}>Specialty *</label>
              <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} required className={fieldClassName}>
                <option value="">Select specialty</option>
                {specialties.map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div>
              <label className={labelClassName}>Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={fieldClassName}
              />
            </div>
          </div>

          {specialty === 'Other / Custom Specialty' && (
            <div>
              <label className={labelClassName}>Custom Specialty *</label>
              <input
                value={customSpecialty}
                onChange={(e) => setCustomSpecialty(e.target.value)}
                required
                className={fieldClassName}
              />
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClassName}>Medical License / Registration Number *</label>
              <input
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                required
                className={fieldClassName}
              />
            </div>
            <div>
              <label className={labelClassName}>Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234..."
                className={fieldClassName}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || loadingFacilities || !!facilityError || facilities.length === 0}
            className="mt-4 w-full rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Saving...' : 'Complete Doctor Setup'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
