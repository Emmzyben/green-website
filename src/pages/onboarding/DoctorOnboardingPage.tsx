import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import AuthSplitLayout from '../../components/landing/AuthSplitLayout';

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

const fieldClassName = 'form-control bg-light border-0 py-3';
const labelClassName = 'form-label fw-bold text-dark mb-1';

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
    <AuthSplitLayout
      title="Set Up Your Doctor Profile."
      subtitle="Connect with an approved hospital or clinic, add your medical specialty, and start seeing patients."
    >
      <div className="mb-4">
        <h4 className="text-uppercase text-primary">Doctor Profile</h4>
        <h2 className="mb-1">Set up your doctor profile</h2>
        <p className="text-muted mb-0">
          Connect with an approved hospital or clinic, add your medical specialty, and start seeing
          patients.
        </p>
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
            className="btn btn-primary w-100 py-3 rounded-pill mt-4"
          >
            {loading ? 'Saving...' : 'Complete Doctor Setup'}
          </button>
        </form>
    </AuthSplitLayout>
  );
}
