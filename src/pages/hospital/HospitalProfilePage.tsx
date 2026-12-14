import React, { useEffect, useState } from 'react';
import { Star, Building2, MapPin, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge } from '../../components/ui/UiPrimitives';
import AccountSettingsCard from '../../components/AccountSettingsCard';
import { formatShortDate } from '../../utils/dateTime';
import { getImageUrl } from '../../utils/image';

export default function HospitalProfilePage() {
  const [app, setApp] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [summary, setSummary] = useState({ average_rating: 0, review_count: 0 });
  const [loading, setLoading] = useState(true);
  const [gpsLat, setGpsLat] = useState('');
  const [gpsLng, setGpsLng] = useState('');
  const [savingGps, setSavingGps] = useState(false);
  const [gpsMessage, setGpsMessage] = useState('');
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    Promise.allSettled([api.get('/providers/application'), api.get('/providers/reviews')])
      .then(([appRes, revRes]) => {
        if (appRes.status === 'fulfilled' && appRes.value.data?.success) {
          const data = appRes.value.data.data;
          setApp(data);
          setGpsLat(data?.gps_lat ? String(data.gps_lat) : '');
          setGpsLng(data?.gps_lng ? String(data.gps_lng) : '');
        }
        if (revRes.status === 'fulfilled' && revRes.value.data?.success) {
          const d = revRes.value.data.data;
          setReviews(d?.reviews || []);
          setSummary({
            average_rating: d?.average_rating || 0,
            review_count: d?.review_count || 0,
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Hospital Profile & Reviews"
        subtitle="Your registered facility information and patient feedback."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 h-fit">
          {Array.isArray(app?.facility_images) && app.facility_images.length > 0 ? (
            <div className="relative h-48 w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
              {app.facility_images.map((img: string, idx: number) => (
                <img
                  key={idx}
                  src={getImageUrl(img) || ''}
                  alt={`${app?.facility_name || 'Hospital'} ${idx + 1}`}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                    idx === imgIdx ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
              ))}
              {app.facility_images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setImgIdx((prev) => (prev - 1 + app.facility_images.length) % app.facility_images.length)
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIdx((prev) => (prev + 1) % app.facility_images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/65 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {app.facility_images.map((_: string, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setImgIdx(idx)}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === imgIdx ? 'w-5 bg-[#00A86B]' : 'w-2 bg-white/70'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (app?.image_url || app?.logo_url) ? (
            <img
              src={getImageUrl(app.image_url || app.logo_url) || ''}
              alt={app?.facility_name || 'Hospital'}
              className="h-44 w-full rounded-xl object-cover border border-slate-100"
            />
          ) : null}
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#00A86B]">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                {app?.facility_name || 'Hospital'}
              </h2>
              <StatusBadge
                label={app?.review_status || 'pending'}
                tone={app?.review_status === 'approved' ? 'green' : 'amber'}
              />
            </div>
          </div>

          <div className="text-xs space-y-2 text-slate-600 pt-2 border-t border-slate-100">
            <p><strong className="text-slate-800">Registration No:</strong> {app?.registration_number || '—'}</p>
            <p><strong className="text-slate-800">Type:</strong> {app?.facility_type || '—'}</p>
            <p><strong className="text-slate-800">Phone:</strong> {app?.facility_phone || '—'}</p>
            <p><strong className="text-slate-800">Email:</strong> {app?.facility_email || '—'}</p>
            <p><strong className="text-slate-800">Address:</strong> {app?.address || '—'}</p>
            <p>
              <strong className="text-slate-800">City / State:</strong>{' '}
              {[app?.city, app?.state].filter(Boolean).join(', ') || '—'}
            </p>
            <p><strong className="text-slate-800">Number of Beds:</strong> {app?.num_beds ?? '—'}</p>
            <p>
              <strong className="text-slate-800">GPS Coordinates:</strong>{' '}
              {app?.gps_lat && app?.gps_lng ? `${app.gps_lat}, ${app.gps_lng}` : '—'}
            </p>
            <p><strong className="text-slate-800">Price Category:</strong> {app?.price_category || 'A'}</p>
            <div className="pt-2 border-t border-slate-100 space-y-1.5">
              <p><strong className="text-slate-800">Admin Name:</strong> {app?.admin_name || '—'}</p>
              <p><strong className="text-slate-800">Admin Role:</strong> {app?.admin_role || '—'}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <MapPin className="h-3.5 w-3.5 text-[#00A86B]" /> Update Location (GPS)
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const q = [app?.address, app?.city, app?.state].filter(Boolean).join(', ');
                    if (!q) {
                      setGpsMessage('No hospital address/city saved.');
                      return;
                    }
                    setGpsMessage('');
                    try {
                      const res = await api.get('/places/autocomplete', { params: { input: q } });
                      const first = res.data?.data?.[0];
                      if (first?.latitude && first?.longitude) {
                        setGpsLat(Number(first.latitude).toFixed(6));
                        setGpsLng(Number(first.longitude).toFixed(6));
                        setGpsMessage(`Found GPS for ${app?.city || q}. Click Save Location.`);
                      } else {
                        setGpsMessage('Could not find GPS for that address.');
                      }
                    } catch {
                      setGpsMessage('Could not geocode address.');
                    }
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  From Address
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!navigator.geolocation) {
                      setGpsMessage('Geolocation is not supported by your browser.');
                      return;
                    }
                    setGpsMessage('');
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setGpsLat(pos.coords.latitude.toFixed(6));
                        setGpsLng(pos.coords.longitude.toFixed(6));
                      },
                      () => setGpsMessage('Unable to get GPS location. Try From Address.'),
                      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
                    );
                  }}
                  className="rounded-lg border border-[#00A86B]/40 bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#00A86B] hover:bg-[#D1FAE5] cursor-pointer"
                >
                  Use Current GPS
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                placeholder="Latitude"
                value={gpsLat}
                onChange={(e) => setGpsLat(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
              />
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                placeholder="Longitude"
                value={gpsLng}
                onChange={(e) => setGpsLng(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
              />
            </div>
            {gpsMessage && (
              <p className="text-[11px] font-semibold text-[#00A86B]">{gpsMessage}</p>
            )}
            <button
              type="button"
              disabled={savingGps}
              onClick={async () => {
                setSavingGps(true);
                setGpsMessage('');
                try {
                  const latitude = Number(gpsLat);
                  const longitude = Number(gpsLng);
                  if (
                    !gpsLat.trim() ||
                    !gpsLng.trim() ||
                    !Number.isFinite(latitude) ||
                    latitude < -90 ||
                    latitude > 90 ||
                    !Number.isFinite(longitude) ||
                    longitude < -180 ||
                    longitude > 180
                  ) {
                    setGpsMessage('Enter a valid latitude (-90 to 90) and longitude (-180 to 180).');
                    return;
                  }
                  const response = await api.patch('/providers/application/location', {
                    latitude,
                    longitude,
                  });
                  if (!response.data?.success) {
                    setGpsMessage(response.data?.message || 'Could not save location.');
                    return;
                  }
                  setApp((current: any) => ({
                    ...current,
                    gps_lat: response.data.data.gps_lat,
                    gps_lng: response.data.data.gps_lng,
                  }));
                  setGpsMessage('Location saved.');
                } catch (error: any) {
                  setGpsMessage(error.response?.data?.message || 'Could not save location.');
                } finally {
                  setSavingGps(false);
                }
              }}
              className="w-full rounded-xl bg-[#00A86B] px-3 py-2 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer"
            >
              {savingGps ? 'Saving...' : 'Save Location'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-slate-900">Patient Reviews</h2>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                {Number(summary.average_rating).toFixed(1)} ({summary.review_count})
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400">No patient reviews yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-slate-900">
                        {r.reviewer_name || 'Patient'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatShortDate(r.created_at)}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-amber-600 mb-1">
                      {'★'.repeat(r.rating)}
                      {'☆'.repeat(Math.max(0, 5 - r.rating))}
                    </div>
                    {r.comment && <p className="text-xs text-slate-600">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <AccountSettingsCard />
        </div>
      </div>
    </div>
  );
}
