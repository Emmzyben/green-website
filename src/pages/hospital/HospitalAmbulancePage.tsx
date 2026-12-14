import React, { useState, useEffect, useCallback } from 'react';
import { Ambulance, Plus, ShieldCheck } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';
import { formatTripDateTime } from '../../utils/dateTime';

const EMERGENCY_TYPES = [
  'Cardiac / Chest Pain',
  'Trauma / Accident',
  'Respiratory Distress',
  'Obstetric / Maternity',
  'Stroke / Neurological',
  'Pediatric Emergency',
  'Inter-Facility Transfer',
  'Other Emergency',
];

export default function HospitalAmbulancePage() {
  const [dispatches, setDispatches] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [hospital, setHospital] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [patientUserId, setPatientUserId] = useState('');
  const [bookingDirection, setBookingDirection] = useState<'inbound' | 'outbound'>('inbound');
  const [emergencyType, setEmergencyType] = useState('Emergency Transport');
  const [location, setLocation] = useState('');
  const [destinationFacilityName, setDestinationFacilityName] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [routeLat, setRouteLat] = useState('');
  const [routeLng, setRouteLng] = useState('');
  const [nearbyHospitals, setNearbyHospitals] = useState<any[]>([]);
  const [priority, setPriority] = useState('Urgent');
  const [fareQuote, setFareQuote] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchDispatches = useCallback(async () => {
    try {
      const res = await api.get('/providers/ambulance/activity');
      if (res.data?.success) {
        const d = res.data.data;
        setDispatches(Array.isArray(d) ? d : d?.dispatches || d?.active || []);
      }
    } catch {
      setErrorMessage('Could not load ambulance dispatches.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDispatches();
    Promise.all([api.get('/providers/patients'), api.get('/providers/application')])
      .then(([patientsRes, hospitalRes]) => {
        const patientData = patientsRes.data?.data;
        setPatients(Array.isArray(patientData) ? patientData : patientData?.patients || []);
        setHospital(hospitalRes.data?.data?.application || hospitalRes.data?.data || null);
      })
      .catch(() => setErrorMessage('Could not load linked patients or hospital location.'));
  }, [fetchDispatches]);

  useEffect(() => {
    const hLat = Number(hospital?.gps_lat);
    const hLng = Number(hospital?.gps_lng);
    if (!Number.isFinite(hLat) || !Number.isFinite(hLng) || (hLat === 0 && hLng === 0)) return;
    api
      .get('/places/nearby-hospitals', { params: { lat: hLat, lng: hLng } })
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.data)) {
          setNearbyHospitals(res.data.data);
        }
      })
      .catch(() => {});
  }, [hospital?.gps_lat, hospital?.gps_lng]);

  const handleErReady = async (id: number) => {
    try {
      await api.post(`/providers/ambulance/dispatches/${id}/er-ready`);
      fetchDispatches();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Could not confirm ER readiness.');
    }
  };

  const invalidateQuote = () => setFareQuote(null);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setErrorMessage('Geolocation is not supported by this browser. Enter coordinates manually.');
      return;
    }
    setErrorMessage('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setRouteLat(position.coords.latitude.toFixed(6));
        setRouteLng(position.coords.longitude.toFixed(6));
        invalidateQuote();
      },
      () => setErrorMessage('Could not get GPS location. Enter coordinates manually.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleGetQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setFareQuote(null);
    if (!patientUserId) {
      setErrorMessage('Select a linked patient to use their wallet for this ride.');
      return;
    }
    const lat = Number(routeLat);
    const lng = Number(routeLng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      setErrorMessage('Enter valid coordinates for the non-hospital location.');
      return;
    }
    if (bookingDirection === 'inbound' && !location.trim()) {
      setErrorMessage('Enter the patient pickup address.');
      return;
    }
    if (bookingDirection === 'outbound' && (!destinationFacilityName.trim() || !destinationAddress.trim())) {
      setErrorMessage('Enter the destination hospital name and address.');
      return;
    }

    const hospitalLat = Number(hospital?.gps_lat);
    const hospitalLng = Number(hospital?.gps_lng);
    if (!Number.isFinite(hospitalLat) || !Number.isFinite(hospitalLng) ||
        (hospitalLat === 0 && hospitalLng === 0)) {
      setErrorMessage('Save your hospital GPS location in your profile before booking a paid ride.');
      return;
    }

    setQuoting(true);
    try {
      const pickupLat = bookingDirection === 'outbound' ? hospitalLat : lat;
      const pickupLng = bookingDirection === 'outbound' ? hospitalLng : lng;
      const destinationLat = bookingDirection === 'inbound' ? hospitalLat : lat;
      const destinationLng = bookingDirection === 'inbound' ? hospitalLng : lng;
      const res = await api.get('/providers/ambulance/quote', {
        params: {
          patient_user_id: patientUserId,
          pickup_lat: pickupLat,
          pickup_lng: pickupLng,
          destination_lat: destinationLat,
          destination_lng: destinationLng,
        },
      });
      if (!res.data?.success || !res.data?.data) {
        setErrorMessage(res.data?.message || 'Could not calculate the ride price.');
        return;
      }
      setFareQuote(res.data.data);
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Could not calculate the ride price.');
    } finally {
      setQuoting(false);
    }
  };

  const handleConfirmBooking = async () => {
    if (!patientUserId || !fareQuote?.sufficient_balance) return;
    const hospitalLat = Number(hospital?.gps_lat);
    const hospitalLng = Number(hospital?.gps_lng);
    const lat = Number(routeLat);
    const lng = Number(routeLng);
    const payload: Record<string, unknown> = {
      patientUserId: Number(patientUserId),
      bookingDirection,
      emergencyType: emergencyType.trim(),
      priority,
    };
    if (bookingDirection === 'inbound') {
      payload.location = location.trim();
      payload.pickupLat = lat;
      payload.pickupLng = lng;
      payload.destinationLat = hospitalLat;
      payload.destinationLng = hospitalLng;
    } else {
      payload.location = `${hospital?.facility_name || 'Hospital'}${hospital?.address ? `, ${hospital.address}` : ''}`;
      payload.destinationFacilityName = destinationFacilityName.trim();
      payload.destinationAddress = destinationAddress.trim();
      payload.destinationLat = lat;
      payload.destinationLng = lng;
    }

    setSubmitting(true);
    setErrorMessage('');
    try {
      await api.post('/providers/ambulance/dispatches', payload);
      setDispatchOpen(false);
      setFareQuote(null);
      setPatientUserId('');
      setLocation('');
      setDestinationFacilityName('');
      setDestinationAddress('');
      setRouteLat('');
      setRouteLng('');
      fetchDispatches();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Could not confirm the paid ride.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (dispatch: any) => {
    if (!window.confirm('Cancel this ambulance ride? Any fare held from the patient wallet will be released or refunded.')) return;
    try {
      await api.post(`/providers/ambulance/dispatches/${dispatch.id}/cancel`);
      setErrorMessage('');
      fetchDispatches();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Could not cancel this ride.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Ambulance Fleet & Dispatches"
        subtitle="Monitor incoming emergency ambulances, confirm ER readiness, and request dispatches."
        action={
          <button
            onClick={() => setDispatchOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Dispatch Ambulance
          </button>
        }
      />

      {errorMessage && (
        <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {errorMessage}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : dispatches.length === 0 ? (
        <EmptyState
          icon={<Ambulance className="h-6 w-6" />}
          title="No ambulance dispatches"
          description="Incoming and hospital-dispatched ambulance trips will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dispatches.map((d) => (
            <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400">
                  {d.dispatch_code || `#${d.id}`}
                </span>
                <StatusBadge
                  label={
                    ({
                      pending_acceptance: 'Pending',
                      broadcasting: 'Broadcasting',
                      accepted: 'Accepted',
                      en_route: 'En Route to Patient',
                      arrived: 'Arrived at Pickup',
                      en_route_hospital: 'En Route to Hospital',
                      on_scene: 'At Hospital',
                      completed: 'Completed',
                      cancelled: 'Cancelled',
                    } as Record<string, string>)[d.status] || String(d.status || 'active').replace(/_/g, ' ')
                  }
                  tone={d.status === 'completed' ? 'green' : 'amber'}
                />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                {d.emergency_type || 'Emergency Dispatch'}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Patient: {d.patient_name || 'Patient'} · {d.location || 'Location pending'}
              </p>
              {d.destination_facility_name && (
                <p className="text-xs text-slate-600 mt-1">Destination: {d.destination_facility_name} · {d.destination_address || ''}</p>
              )}
              {Number(d.total_fare || 0) > 0 && (
                <p className="text-xs font-bold text-emerald-700 mt-2">
                  Ride amount: ₦{Number(d.total_fare).toLocaleString()} · {d.payment_status === 'held' ? 'Wallet held' : d.payment_status}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                {formatTripDateTime(d.created_at)}
              </p>

              {!d.er_acknowledged && d.status !== 'completed' && d.status !== 'cancelled' && (
                <button
                  onClick={() => handleErReady(d.id)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-[#00A86B]" /> Confirm ER Ready
                </button>
              )}
              {['pending_acceptance', 'broadcasting', 'accepted', 'arriving', 'en_route'].includes(d.status) && (
                <button
                  onClick={() => handleCancel(d)}
                  className="mt-4 ml-2 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  Cancel ride
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={dispatchOpen} onClose={() => { setDispatchOpen(false); setFareQuote(null); setErrorMessage(''); }} title="Book Paid Ambulance Ride">
        <form onSubmit={handleGetQuote} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Linked patient *</label>
            <select
              value={patientUserId}
              onChange={(e) => { setPatientUserId(e.target.value); invalidateQuote(); }}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none">
              <option value="">Select a patient</option>
              {patients.map((patient) => {
                const id = patient.patient_user_id || patient.user_id || patient.id;
                return <option key={id} value={id}>{patient.full_name || 'Patient'} · Wallet checked at quote</option>;
              })}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Ride direction *</label>
            <select
              value={bookingDirection}
              onChange={(e) => { setBookingDirection(e.target.value as 'inbound' | 'outbound'); setFareQuote(null); setRouteLat(''); setRouteLng(''); }}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            >
              <option value="inbound">Pickup patient and bring to this hospital</option>
              <option value="outbound">Pickup from this hospital and transfer out</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Emergency Type *</label>
            <select
              value={emergencyType}
              onChange={(e) => { setEmergencyType(e.target.value); invalidateQuote(); }}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            >
              <option value="">Select emergency type</option>
              {EMERGENCY_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          {bookingDirection === 'inbound' ? (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Patient pickup address *</label>
              <input value={location} onChange={(e) => { setLocation(e.target.value); invalidateQuote(); }} required className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none" />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Destination Hospital *</label>
              <select
                value={destinationFacilityName}
                onChange={(e) => {
                  const chosen = nearbyHospitals.find((h) => h.facility_name === e.target.value);
                  setDestinationFacilityName(e.target.value);
                  if (chosen) {
                    setDestinationAddress([chosen.address, chosen.city, chosen.state].filter(Boolean).join(', '));
                    if (chosen.gps_lat) setRouteLat(String(chosen.gps_lat));
                    if (chosen.gps_lng) setRouteLng(String(chosen.gps_lng));
                  }
                  invalidateQuote();
                }}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              >
                <option value="">Select destination hospital</option>
                {nearbyHospitals.map((h) => (
                  <option key={h.user_id || h.id || h.facility_name} value={h.facility_name}>
                    {h.facility_name}{h.city ? ` (${h.city})` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Priority</label>
            <select
              value={priority}
              onChange={(e) => { setPriority(e.target.value); invalidateQuote(); }}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            >
              <option value="Critical">Critical</option>
              <option value="Urgent">Urgent</option>
              <option value="Standard">Standard</option>
            </select>
          </div>
          <button type="submit" disabled={quoting || !patients.length} className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer">
            {quoting ? 'Calculating fare...' : 'Calculate ride price'}
          </button>
          {fareQuote && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <h3 className="font-bold text-slate-900">Ride price</h3>
              <div className="mt-2 space-y-1 text-sm text-slate-700">
                <p>Distance: {Number(fareQuote.distance_km).toLocaleString()} km</p>
                <p>Platform fee ({Number(fareQuote.platform_fee_percentage).toLocaleString()}%): ₦{Number(fareQuote.platform_fee_amount).toLocaleString()}</p>
                <p className="text-base font-extrabold text-slate-900">Total: ₦{Number(fareQuote.total_fare).toLocaleString()}</p>
                <p>Available patient balance: ₦{Number(fareQuote.available_wallet_balance).toLocaleString()}</p>
                <p>Driver net after completion: ₦{Number(fareQuote.driver_net_amount).toLocaleString()}</p>
              </div>
              <p className="mt-2 text-xs text-slate-600">Confirming holds this amount in the patient's wallet. It cannot be spent while pending.</p>
              {!fareQuote.sufficient_balance && <p className="mt-2 text-xs font-bold text-red-700">Insufficient patient wallet balance. The ride cannot be confirmed.</p>}
              <button type="button" onClick={handleConfirmBooking} disabled={!fareQuote.sufficient_balance || submitting} className="mt-4 w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] disabled:opacity-50 cursor-pointer">
                {submitting ? 'Reserving wallet funds...' : 'Confirm ride and hold fare'}
              </button>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
