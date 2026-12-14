import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble,
  CalendarCheck,
  Stethoscope,
  Ambulance,
  Users,
  ArrowRight,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge } from '../../components/ui/UiPrimitives';

declare global {
  interface Window {
    L?: any;
  }
}

export default function HospitalDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [pendingAffiliations, setPendingAffiliations] = useState(0);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const [dashRes, staffRes] = await Promise.allSettled([
        api.get('/providers/dashboard'),
        api.get('/providers/doctors'),
      ]);
      if (dashRes.status === 'fulfilled' && dashRes.value.data?.success) {
        setData(dashRes.value.data.data);
      }
      if (staffRes.status === 'fulfilled' && staffRes.value.data?.success) {
        const list = Array.isArray(staffRes.value.data.data) ? staffRes.value.data.data : [];
        const pending = list.filter(
          (s: any) => s.affiliation_status === 'pending' && s.initiated_by === 'doctor'
        ).length;
        setPendingAffiliations(pending);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const timer = setInterval(fetchDashboard, 15000);
    return () => clearInterval(timer);
  }, [fetchDashboard]);

  // Initialize / update Leaflet map for ambulance fleet
  useEffect(() => {
    if (!mapContainerRef.current || !window.L || !data) return;
    const L = window.L;
    const lat = Number(data.facility?.gps_lat) || 6.5244;
    const lng = Number(data.facility?.gps_lng) || 3.3792;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([lat, lng], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
      }).addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    // Clear existing markers
    map.eachLayer((layer: any) => {
      if (layer instanceof L.Marker || layer instanceof L.CircleMarker) {
        map.removeLayer(layer);
      }
    });

    // Hospital marker
    L.circleMarker([lat, lng], {
      radius: 10,
      color: '#065F46',
      fillColor: '#00A86B',
      fillOpacity: 0.9,
      weight: 2,
    })
      .addTo(map)
      .bindPopup(`<strong>${data.facility?.facility_name || 'Your Hospital'}</strong>`);

    const dispatches = data.emergencies?.activeDispatches || [];
    dispatches.forEach((d: any) => {
      const dLat = Number(d.pickup_lat);
      const dLng = Number(d.pickup_lng);
      if (Number.isFinite(dLat) && Number.isFinite(dLng)) {
        L.circleMarker([dLat, dLng], {
          radius: 8,
          color: '#991B1B',
          fillColor: '#DC2626',
          fillOpacity: 0.85,
          weight: 2,
        })
          .addTo(map)
          .bindPopup(
            `<strong>${d.emergency_type || 'Emergency'}</strong><br/>${d.patient_name || 'Patient'}`
          );
      }
    });
  }, [data]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
      </div>
    );
  }

  const facility = data?.facility || {};
  const capacity = data?.capacity || {};
  const staff = data?.staff || {};
  const emergencies = data?.emergencies || {};
  const bookings = data?.bookings || {};

  return (
    <div>
      <PageHeader
        title={facility.facility_name || 'Hospital Dashboard'}
        subtitle={
          facility.city
            ? `${facility.city}${facility.state ? `, ${facility.state}` : ''} · Live operations`
            : 'Front desk, ward capacity, staff, and emergency fleet'
        }
        action={
          <>
            <button
              onClick={() => navigate('/hospital/bookings')}
              className="inline-flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
            >
              <CalendarCheck className="h-4 w-4 text-[#00A86B]" />
              Front Desk ({bookings.pending || 0})
            </button>
            <button
              onClick={() => navigate('/hospital/admit')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              Admit Patient
            </button>
          </>
        }
      />

      {facility.review_status && facility.review_status !== 'approved' && (
        <div
          className={`mb-6 rounded-2xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
            facility.review_status === 'rejected'
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className={`h-5 w-5 shrink-0 mt-0.5 ${
                facility.review_status === 'rejected' ? 'text-red-600' : 'text-amber-600'
              }`}
            />
            <div>
              <p className="text-sm font-extrabold">
                {facility.review_status === 'rejected'
                  ? 'Hospital Application Not Approved'
                  : 'Hospital Pending Admin Approval'}
              </p>
              <p className="text-xs mt-0.5 opacity-90">
                {facility.review_status === 'rejected'
                  ? 'Your facility application was not approved. Please review your details in Hospital Profile or contact support.'
                  : 'Your facility is currently under review. Patients and doctors will be able to find and book your hospital once approved.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/hospital/profile')}
            className="shrink-0 rounded-xl bg-white/80 border border-current/20 px-4 py-2 text-xs font-bold hover:bg-white cursor-pointer"
          >
            View Profile
          </button>
        </div>
      )}

      {pendingAffiliations > 0 && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Stethoscope className="h-5 w-5 text-[#00A86B] shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-slate-900">
              {pendingAffiliations} pending doctor affiliation{' '}
              {pendingAffiliations === 1 ? 'request' : 'requests'} waiting for your review.
            </p>
          </div>
          <button
            onClick={() => navigate('/hospital/staff')}
            className="shrink-0 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Review Requests
          </button>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <StatCard
          label="Front Desk Queue"
          value={bookings.pending || 0}
          hint={bookings.pending > 0 ? 'Awaiting check-in' : 'All checked in'}
          icon={<CalendarCheck className="h-5 w-5" />}
          tone={bookings.pending > 0 ? 'amber' : 'green'}
          onClick={() => navigate('/hospital/bookings')}
        />
        <StatCard
          label="Available Beds"
          value={capacity.availableBeds ?? 0}
          hint={`of ${capacity.totalBeds ?? 0} total beds`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="green"
          onClick={() => navigate('/hospital/capacity')}
        />
        <StatCard
          label="Staff on Duty"
          value={staff.staffOnDuty ?? 0}
          hint={`${staff.doctorsOnDuty ?? 0} doctors`}
          icon={<Stethoscope className="h-5 w-5" />}
          tone="sky"
          onClick={() => navigate('/hospital/staff')}
        />
        <StatCard
          label="Admitted Patients"
          value={capacity.activeAdmissions ?? 0}
          hint="Currently inpatient"
          icon={<Users className="h-5 w-5" />}
          tone="slate"
          onClick={() => navigate('/hospital/patients')}
        />
        <StatCard
          label="Active Ambulances"
          value={emergencies.incomingCount ?? 0}
          hint={
            emergencies.criticalCount > 0
              ? `${emergencies.criticalCount} critical`
              : 'Live dispatches'
          }
          icon={<Ambulance className="h-5 w-5" />}
          tone={emergencies.incomingCount > 0 ? 'red' : 'slate'}
          onClick={() => navigate('/hospital/ambulance')}
        />
      </div>

      {/* Two-column lower section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">


        {/* Incoming Emergency Alert / Quick Summary */}
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold text-slate-900">Today&apos;s Activity</h2>
              <StatusBadge label="Live" tone="green" />
            </div>

            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Bookings Today</span>
                <span className="text-sm font-extrabold text-slate-900">
                  {bookings.today ?? 0}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600">Total Facility Bookings</span>
                <span className="text-sm font-extrabold text-slate-900">
                  {bookings.total ?? 0}
                </span>
              </div>
              <div className="rounded-xl bg-[#ECFDF5] p-3.5 border border-[#A7F3D0] flex items-center justify-between">
                <span className="text-xs font-semibold text-[#065F46]">Awaiting Check-In</span>
                <span className="text-sm font-extrabold text-[#065F46]">
                  {bookings.pending ?? 0}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/hospital/bookings')}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Open Front Desk Queue <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
