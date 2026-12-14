import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Clock, Plus, Trash2, Building2, Timer, Calendar } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, EmptyState, Modal } from '../../components/ui/UiPrimitives';
import { formatVisitTime } from '../../utils/dateTime';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DEFAULT_HOURS = [
  { start: '08:00', end: '12:00', label: 'Morning (8 AM – 12 PM)' },
  { start: '09:00', end: '13:00', label: 'Morning Peak (9 AM – 1 PM)' },
  { start: '10:00', end: '14:00', label: 'Midday (10 AM – 2 PM)' },
  { start: '13:00', end: '17:00', label: 'Afternoon (1 PM – 5 PM)' },
  { start: '14:00', end: '18:00', label: 'Late Afternoon (2 PM – 6 PM)' },
  { start: '08:00', end: '16:00', label: 'Full Day (8 AM – 4 PM)' },
];

const SLOT_DURATIONS = [15, 20, 30, 45, 60];

export default function DoctorSchedulePage() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [affiliations, setAffiliations] = useState<any[]>([]);
  const [facilityFilter, setFacilityFilter] = useState<number | 'all'>('all');
  const [loading, setLoading] = useState(true);

  // Modal state
  const [open, setOpen] = useState(false);
  const [providerUserId, setProviderUserId] = useState('');
  const [selectedDay, setSelectedDay] = useState<number>(2); // 1=Sunday, 2=Monday...
  const [useCustomHours, setUseCustomHours] = useState(false);
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(1);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('13:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const fetchSchedules = useCallback(async () => {
    try {
      const [sRes, pRes] = await Promise.allSettled([
        api.get('/doctors/schedules'),
        api.get('/doctors/profile'),
      ]);
      if (sRes.status === 'fulfilled' && sRes.value.data?.success) {
        setSchedules(sRes.value.data.data || []);
      }
      if (pRes.status === 'fulfilled' && pRes.value.data?.success) {
        const affs = (pRes.value.data.data?.affiliations || []).filter(
          (a: any) => a.affiliation_status === 'active'
        );
        setAffiliations(affs);
        if (affs[0]?.provider_user_id && !providerUserId) {
          setProviderUserId(String(affs[0].provider_user_id));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [providerUserId]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const filteredSchedules = useMemo(() => {
    if (facilityFilter === 'all') return schedules;
    return schedules.filter((s) => Number(s.provider_user_id) === facilityFilter);
  }, [schedules, facilityFilter]);

  const uniqueActiveDays = useMemo(() => {
    return new Set(schedules.map((s) => s.day_of_week).filter(Boolean)).size;
  }, [schedules]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenStart = useCustomHours ? startTime : DEFAULT_HOURS[selectedPresetIdx].start;
    const chosenEnd = useCustomHours ? endTime : DEFAULT_HOURS[selectedPresetIdx].end;

    if (!chosenStart || !chosenEnd) {
      setError('Start and end time are required.');
      return;
    }

    setError('');
    setCreating(true);
    try {
      const payload: any = {
        dayOfWeek: selectedDay,
        startTime: chosenStart.length === 5 ? `${chosenStart}:00` : chosenStart,
        endTime: chosenEnd.length === 5 ? `${chosenEnd}:00` : chosenEnd,
        slotDuration,
      };
      if (providerUserId) {
        payload.providerUserId = Number(providerUserId);
      }
      const res = await api.post('/doctors/schedules', payload);
      if (res.data?.success) {
        setOpen(false);
        fetchSchedules();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save schedule slot.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Remove this working-hours slot?')) return;
    await api.delete(`/doctors/schedules/${id}`);
    fetchSchedules();
  };

  return (
    <div>
      <PageHeader
        title="Schedule"
        subtitle="Set your weekly consultation windows and slot durations for each hospital."
        action={
          <button
            onClick={() => {
              setError('');
              if (affiliations[0]?.provider_user_id && !providerUserId) {
                setProviderUserId(String(affiliations[0].provider_user_id));
              }
              setOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Schedule
          </button>
        }
      />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Weekly Slots"
          value={schedules.length}
          hint="Configured time windows"
          icon={<Clock className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Days Active"
          value={uniqueActiveDays}
          hint="Days per week"
          icon={<Calendar className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          label="Hospitals"
          value={affiliations.length}
          hint="Active affiliations"
          icon={<Building2 className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      {/* Multi-hospital filter pills */}
      {affiliations.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2">
          <button
            onClick={() => setFacilityFilter('all')}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              facilityFilter === 'all'
                ? 'bg-[#00A86B] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            All Hospitals ({schedules.length})
          </button>
          {affiliations.map((a) => {
            const count = schedules.filter(
              (s) => Number(s.provider_user_id) === Number(a.provider_user_id)
            ).length;
            const active = facilityFilter === Number(a.provider_user_id);
            return (
              <button
                key={a.provider_user_id}
                onClick={() => setFacilityFilter(Number(a.provider_user_id))}
                className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
                  active
                    ? 'bg-[#00A86B] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {a.facility_name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : filteredSchedules.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-6 w-6" />}
          title="No Working Hours Set"
          description="Add your available days and consultation windows so patients can book visits with you."
          action={
            <button
              onClick={() => setOpen(true)}
              className="rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Add Working Hours
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSchedules.map((s) => {
            const dayName = s.day_of_week ? DAYS[s.day_of_week - 1] || 'Weekly' : s.schedule_date || 'Special Date';
            return (
              <div
                key={s.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-base font-extrabold text-slate-900">{dayName}</h3>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-bold text-[#065F46]">
                        <Timer className="h-3 w-3 text-[#00A86B]" />
                        {s.slot_duration || 30}m
                      </span>
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        title="Remove slot"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm font-semibold text-[#00A86B]">
                    <Clock className="h-4 w-4" />
                    <span>
                      {formatVisitTime(s.start_time)} – {formatVisitTime(s.end_time)}
                    </span>
                  </div>
                </div>

                {s.facility_name && (
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    <span className="truncate">{s.facility_name}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Schedule Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add Working Hours"
        subtitle="Choose a hospital, day of the week, consultation window, and slot duration."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {affiliations.length > 0 && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Hospital</label>
              <select
                value={providerUserId}
                onChange={(e) => setProviderUserId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              >
                {affiliations.map((a) => (
                  <option key={a.provider_user_id} value={a.provider_user_id}>
                    {a.facility_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Day of Week</label>
            <div className="grid grid-cols-4 gap-1.5">
              {DAYS.map((d, idx) => {
                const dayNum = idx + 1; // 1=Sunday..7=Saturday
                const active = selectedDay === dayNum;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(dayNum)}
                    className={`rounded-xl py-2 text-xs font-bold cursor-pointer ${
                      active
                        ? 'bg-[#00A86B] text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {d.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700">Working Hours</label>
              <button
                type="button"
                onClick={() => setUseCustomHours((v) => !v)}
                className="text-xs font-bold text-[#00A86B] hover:text-[#008F5B] cursor-pointer"
              >
                {useCustomHours ? 'Use preset hours' : 'Enter custom time'}
              </button>
            </div>

            {useCustomHours ? (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
                />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
                />
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {DEFAULT_HOURS.map((h, i) => {
                  const active = selectedPresetIdx === i;
                  return (
                    <button
                      key={h.label}
                      type="button"
                      onClick={() => setSelectedPresetIdx(i)}
                      className={`rounded-xl border p-2.5 text-left text-xs font-semibold cursor-pointer ${
                        active
                          ? 'border-[#00A86B] bg-[#ECFDF5] text-[#065F46]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {h.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Slot Duration (minutes per patient)
            </label>
            <div className="flex gap-2">
              {SLOT_DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setSlotDuration(mins)}
                  className={`flex-1 rounded-xl py-2 text-xs font-bold cursor-pointer ${
                    slotDuration === mins
                      ? 'bg-[#00A86B] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-600'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {creating ? 'Saving...' : 'Save Working Hours'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
