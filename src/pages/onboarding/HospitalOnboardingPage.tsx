import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const fieldClassName =
  'w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#00A86B] focus:outline-none';
const labelClassName = 'block text-xs font-bold text-slate-700 mb-1.5';

const documentFields = [
  { key: 'gov_license', label: 'Government license' },
  { key: 'accreditation_cert', label: 'Accreditation certificate' },
  { key: 'proof_of_operation', label: 'Proof of operation' },
] as const;

type DocumentKey = (typeof documentFields)[number]['key'];

async function uploadFile(file: File) {
  const formData = new FormData();
  formData.append('files', file);
  const response = await api.post('/upload/multiple', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const url = response.data?.files?.[0]?.url;
  if (!response.data?.success || typeof url !== 'string' || !url.trim()) {
    throw new Error(`Could not upload ${file.name}.`);
  }
  return url.trim();
}

export default function HospitalOnboardingPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [facilityName, setFacilityName] = useState('');
  const [facilityType, setFacilityType] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [facilityEmail, setFacilityEmail] = useState('');
  const [facilityPhone, setFacilityPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [gpsLat, setGpsLat] = useState('');
  const [gpsLng, setGpsLng] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminRole, setAdminRole] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [documents, setDocuments] = useState<Record<DocumentKey, File | null>>({
    gov_license: null,
    accreditation_cert: null,
    proof_of_operation: null,
  });
  const [facilityImages, setFacilityImages] = useState<File[]>([]);
  const [numBeds, setNumBeds] = useState('');
  const [emergencyUnit, setEmergencyUnit] = useState('');
  const [icuAvailability, setIcuAvailability] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (documentFields.some(({ key }) => !documents[key])) {
      setError('Upload the government license, accreditation certificate, and proof of operation.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const docUrls: Partial<Record<DocumentKey, string>> = {};
      for (const { key } of documentFields) {
        const file = documents[key];
        if (!file) {
          throw new Error('All required facility documents must be uploaded.');
        }
        docUrls[key] = await uploadFile(file);
      }

      const uploadedImages = await Promise.all(facilityImages.map(uploadFile));
      const response = await api.post('/providers/apply', {
        facilityName: facilityName.trim(),
        registrationNumber: registrationNumber.trim(),
        facilityType,
        facilityEmail: facilityEmail.trim(),
        facilityPhone: facilityPhone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        gpsLat: gpsLat.trim() ? Number(gpsLat) : null,
        gpsLng: gpsLng.trim() ? Number(gpsLng) : null,
        adminName: adminName.trim(),
        adminRole,
        adminPhone: adminPhone.trim(),
        numBeds: Number(numBeds),
        emergencyUnit: emergencyUnit === 'Yes',
        icuAvailable: icuAvailability === 'Yes',
        facilityImages: uploadedImages,
        docUrls,
      });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Application submission was not confirmed.');
      }
      await refreshUser();
      navigate('/hospital');
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Could not submit hospital application.');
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
            Set up your hospital profile.
          </h1>
          <p className="mt-4 text-emerald-50/90 text-sm leading-relaxed">
            Provide your facility details, administrator information, and verification
            documents so our team can approve your hospital.
          </p>
        </div>
        <p className="relative z-10 text-xs text-emerald-100/75">
          Need help? Contact support@greenhealth.ng
        </p>
      </div>

      {/* Right onboarding form */}
      <div className="flex-1 py-10 px-4 sm:px-8 overflow-y-auto">
        <div className="mx-auto max-w-2xl rounded-2xl border border-white/70 bg-white/80 backdrop-blur-xl p-8 shadow-sm">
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
              <h2 className="text-2xl font-extrabold text-slate-900">Hospital Onboarding</h2>
              <p className="mt-1 text-xs text-slate-500">
                Complete your facility, administrator, documentation, and capacity details.
              </p>
            </div>
          </div>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Facility details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Facility Name *</label>
                <input value={facilityName} onChange={(e) => setFacilityName(e.target.value)} required className={fieldClassName} />
              </div>
              <div>
                <label className={labelClassName}>Registration Number *</label>
                <input value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} required className={fieldClassName} />
              </div>
              <div>
                <label className={labelClassName}>Facility Type *</label>
                <select value={facilityType} onChange={(e) => setFacilityType(e.target.value)} required className={fieldClassName}>
                  <option value="">Select facility type</option>
                  <option value="Emergency">Emergency</option>
                  <option value="Hospital">Hospital</option>
                  <option value="Diagnostic/Lab">Diagnostic/Lab</option>
                  <option value="Pharmacy">Pharmacy</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Facility Email *</label>
                <input type="email" value={facilityEmail} onChange={(e) => setFacilityEmail(e.target.value)} required className={fieldClassName} />
              </div>
              <div>
                <label className={labelClassName}>Facility Phone *</label>
                <input type="tel" value={facilityPhone} onChange={(e) => setFacilityPhone(e.target.value)} required className={fieldClassName} />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Location</h2>
            <div>
              <label className={labelClassName}>Street Address *</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)} required className={fieldClassName} />
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={labelClassName}>City *</label>
                <input value={city} onChange={(e) => setCity(e.target.value)} required className={fieldClassName} />
              </div>
              <div>
                <label className={labelClassName}>State *</label>
                <input value={stateName} onChange={(e) => setStateName(e.target.value)} required className={fieldClassName} />
              </div>
              <div>
                <label className={labelClassName}>Number of beds *</label>
                <input type="number" min="0" value={numBeds} onChange={(e) => setNumBeds(e.target.value)} required className={fieldClassName} />
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Facility GPS Coordinates</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      setError('Geolocation is not supported by your browser.');
                      return;
                    }
                    setError('');
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setGpsLat(pos.coords.latitude.toFixed(6));
                        setGpsLng(pos.coords.longitude.toFixed(6));
                      },
                      () => {
                        setError('Unable to retrieve GPS location. Please allow location access or enter manually.');
                      },
                      { enableHighAccuracy: true, timeout: 10000 }
                    );
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#00A86B]/40 bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#00A86B] hover:bg-[#D1FAE5] cursor-pointer"
                >
                  Use Current GPS
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClassName}>Latitude (GPS)</label>
                  <input type="number" step="any" placeholder="e.g. 9.0765" value={gpsLat} onChange={(e) => setGpsLat(e.target.value)} className={fieldClassName} />
                </div>
                <div>
                  <label className={labelClassName}>Longitude (GPS)</label>
                  <input type="number" step="any" placeholder="e.g. 7.3986" value={gpsLng} onChange={(e) => setGpsLng(e.target.value)} className={fieldClassName} />
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Administrator details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>Admin Full Name *</label>
                <input value={adminName} onChange={(e) => setAdminName(e.target.value)} required className={fieldClassName} />
              </div>
              <div>
                <label className={labelClassName}>Admin Role *</label>
                <select value={adminRole} onChange={(e) => setAdminRole(e.target.value)} required className={fieldClassName}>
                  <option value="">Select admin role</option>
                  <option>Hospital Administrator</option>
                  <option>Medical Director</option>
                  <option>Chief Medical Officer</option>
                  <option>Operations Manager</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Admin Phone *</label>
                <input type="tel" value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} required className={fieldClassName} />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Required documents</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {documentFields.map(({ key, label }) => (
                <div key={key}>
                  <label className={labelClassName}>{label} *</label>
                  <input
                    type="file"
                    required
                    accept="image/jpeg,image/png,application/pdf"
                    onChange={(e) => setDocuments((current) => ({ ...current, [key]: e.target.files?.[0] || null }))}
                    className={fieldClassName}
                  />
                </div>
              ))}
              <div>
                <label className={labelClassName}>Facility Photos</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  onChange={(e) => setFacilityImages(Array.from(e.target.files || []))}
                  className={fieldClassName}
                />
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Capacity</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClassName}>ICU Availability *</label>
                <select value={icuAvailability} onChange={(e) => setIcuAvailability(e.target.value)} required className={fieldClassName}>
                  <option value="">Select Yes/No</option>
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </div>
              <div>
                <label className={labelClassName}>Emergency Unit *</label>
                <select value={emergencyUnit} onChange={(e) => setEmergencyUnit(e.target.value)} required className={fieldClassName}>
                  <option value="">Select Yes/No</option>
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </div>
            </div>
          </section>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Uploading and submitting...' : 'Submit Application'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
