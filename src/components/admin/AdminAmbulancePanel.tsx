import React, { useEffect, useState, useCallback } from 'react';
import { Ambulance, Save, CheckCircle2, XCircle, Route } from 'lucide-react';
import api from '../../api/client';
import { StatusBadge } from '../ui/UiPrimitives';

export default function AdminAmbulancePanel({ reviewOnly = false }: { reviewOnly?: boolean }) {
  const [baseFare, setBaseFare] = useState('80000');
  const [perKmRate, setPerKmRate] = useState('500');
  const [minimumFare, setMinimumFare] = useState('80000');
  const [platformFeePercentage, setPlatformFeePercentage] = useState('0');
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingMsg, setPricingMsg] = useState('');

  const [units, setUnits] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [selectedUnitUserId, setSelectedUnitUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      if (reviewOnly) {
        const unitsRes = await api.get('/admin/ambulance/units');
        setUnits(unitsRes.data?.data ?? []);
        return;
      }
      const [priceRes, unitsRes, tripsRes] = await Promise.allSettled([
        api.get('/admin/ambulance/pricing'),
        api.get('/admin/ambulance/units'),
        api.get('/admin/ambulance/trips', {
          params: selectedUnitUserId ? { ambulance_user_id: selectedUnitUserId } : {},
        }),
      ]);
      if (priceRes.status === 'fulfilled' && priceRes.value.data?.data) {
        const p = priceRes.value.data.data;
        setBaseFare(String(p.base_fare ?? 80000));
        setPerKmRate(String(p.per_km_rate ?? 500));
        setMinimumFare(String(p.minimum_fare ?? 80000));
        setPlatformFeePercentage(String(p.platform_fee_percentage ?? 0));
      }
      if (unitsRes.status === 'fulfilled') setUnits(unitsRes.value.data?.data ?? []);
      if (tripsRes.status === 'fulfilled') setTrips(tripsRes.value.data?.data ?? []);
    } catch (error: any) {
      setLoadError(error?.response?.data?.message || error?.message || 'Ambulance review data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [selectedUnitUserId, reviewOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPricing(true);
    setPricingMsg('');
    try {
      await api.put('/admin/ambulance/pricing', {
        base_fare: Number(baseFare),
        per_km_rate: Number(perKmRate),
        minimum_fare: Number(minimumFare),
        platform_fee_percentage: Number(platformFeePercentage),
      });
      setPricingMsg('Ambulance pricing saved.');
    } catch {
      setPricingMsg('Failed to save pricing.');
    } finally {
      setSavingPricing(false);
    }
  };

  const handleUnitStatus = async (id: number, review_status: 'approved' | 'rejected') => {
    setLoadError('');
    try {
      await api.patch(`/admin/ambulance/units/${id}/status`, { review_status });
      await loadData();
    } catch (error: any) {
      setLoadError(error?.response?.data?.message || error?.message || 'Ambulance status could not be updated.');
    }
  };

  return (
    <div className="space-y-6">
      {loadError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{loadError}</p>}
      {/* Pricing Configuration */}
      {!reviewOnly && <form
        onSubmit={handleSavePricing}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Ambulance className="h-4 w-4 text-[#00A86B]" />
            Ambulance Pricing (Base Fare + Per-KM)
          </div>
          {pricingMsg && <span className="text-xs font-bold text-[#00A86B]">{pricingMsg}</span>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Base Fare (₦)</label>
            <input
              type="number"
              min={0}
              value={baseFare}
              onChange={(e) => setBaseFare(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Per-KM Rate (₦/km)</label>
            <input
              type="number"
              min={0}
              value={perKmRate}
              onChange={(e) => setPerKmRate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Minimum Fare (₦)</label>
            <input
              type="number"
              min={0}
              value={minimumFare}
              onChange={(e) => setMinimumFare(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Platform Fee (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={platformFeePercentage}
              onChange={(e) => setPlatformFeePercentage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={savingPricing}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            {savingPricing ? 'Saving...' : 'Save Pricing'}
          </button>
        </div>

        <p className="text-[11px] text-slate-500">
          Example 10 km trip: ₦{Number(baseFare || 0).toLocaleString()} + (10 × ₦
          {Number(perKmRate || 0).toLocaleString()}) ={' '}
          <strong className="text-slate-800">
            ₦
            {Math.max(
              Number(minimumFare || 0),
              Number(baseFare || 0) + 10 * Number(perKmRate || 0)
            ).toLocaleString()}
          </strong>
        </p>
      </form>}

      {/* Ambulance Units Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-slate-900">Registered Ambulance Units</h3>
          {!reviewOnly && selectedUnitUserId && (
            <button
              onClick={() => setSelectedUnitUserId(null)}
              className="text-xs font-bold text-[#00A86B] hover:underline cursor-pointer"
            >
              Show All Trips
            </button>
          )}
        </div>
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading ambulance units...</div>
        ) : units.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No ambulance units registered yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Online</th>
                {!reviewOnly && <th className="px-4 py-3">Trips</th>}
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {units.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {u.driver_name || 'Driver'}
                    <span className="block text-[11px] font-normal text-slate-500">{u.email || u.phone}</span>
                  </td>
                  {!reviewOnly && <td className="px-4 py-3">
                    {u.vehicle_plate || '—'}
                    <span className="block text-[11px] text-slate-500">{u.vehicle_type || ''}</span>
                  </td>}
                  <td className="px-4 py-3">
                    <StatusBadge label={u.is_online ? 'Online' : 'Offline'} tone={u.is_online ? 'green' : 'slate'} />
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => setSelectedUnitUserId(u.user_id)}
                      className="inline-flex items-center gap-1 font-bold text-[#00A86B] hover:underline cursor-pointer"
                    >
                      <Route className="h-3.5 w-3.5" /> {u.trip_count ?? 0} trips
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      label={u.review_status || 'pending'}
                      tone={u.review_status === 'approved' ? 'green' : u.review_status === 'rejected' ? 'red' : 'amber'}
                    />
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {u.review_status !== 'approved' && (
                      <button
                        onClick={() => handleUnitStatus(u.id, 'approved')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#00A86B] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="h-3 w-3" /> Approve
                      </button>
                    )}
                    {u.review_status !== 'rejected' && (
                      <button
                        onClick={() => handleUnitStatus(u.id, 'rejected')}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-600 cursor-pointer"
                      >
                        <XCircle className="h-3 w-3" /> Suspend
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Ambulance Trips Table */}
      {!reviewOnly && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-extrabold text-slate-900">
              Ambulance Trips {selectedUnitUserId ? '(Filtered by Unit)' : ''}
            </h3>
          </div>
          {trips.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">No ambulance trips found.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Trip ID</th>
                  <th className="px-4 py-3">Unit / Driver</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Distance</th>
                  <th className="px-4 py-3">Total Fare</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono">#{t.id}</td>
                    <td className="px-4 py-3 font-semibold">{t.driver_name || 'Unassigned'}</td>
                    <td className="px-4 py-3">{t.patient_name || '—'}</td>
                    <td className="px-4 py-3">{Number(t.distance_km || 0).toFixed(1)} km</td>
                    <td className="px-4 py-3 font-bold">₦{Number(t.total_fare || 0).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <StatusBadge label={t.status} tone={t.status === 'completed' ? 'green' : 'amber'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
