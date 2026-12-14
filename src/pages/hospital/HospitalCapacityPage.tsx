import React, { useState, useEffect, useCallback } from 'react';
import { BedDouble, Plus, Wrench, Users, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';

export default function HospitalCapacityPage() {
  const [tab, setTab] = useState<'wards' | 'equipment' | 'staff'>('wards');
  const [summary, setSummary] = useState<any>({});
  const [wards, setWards] = useState<any[]>([]);
  const [beds, setBeds] = useState<any[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Ward Modal
  const [wardModal, setWardModal] = useState(false);
  const [wardName, setWardName] = useState('');
  const [wardDesc, setWardDesc] = useState('');

  // Add Bed Modal
  const [bedModal, setBedModal] = useState(false);
  const [bedWard, setBedWard] = useState('');
  const [bedNumber, setBedNumber] = useState('');

  // Add Equipment Modal
  const [eqModal, setEqModal] = useState(false);
  const [eqName, setEqName] = useState('');
  const [eqCategory, setEqCategory] = useState('Diagnostic');
  const [eqQty, setEqQty] = useState('5');

  const fetchAll = useCallback(async () => {
    try {
      const [sumRes, wRes, bRes, eRes, sRes] = await Promise.allSettled([
        api.get('/providers/capacity/summary'),
        api.get('/providers/capacity/wards'),
        api.get('/providers/capacity/beds'),
        api.get('/providers/capacity/equipment'),
        api.get('/providers/capacity/staff'),
      ]);
      if (sumRes.status === 'fulfilled' && sumRes.value.data?.success) {
        setSummary(sumRes.value.data.data || {});
      }
      if (wRes.status === 'fulfilled' && wRes.value.data?.success) {
        const list = wRes.value.data.data || [];
        setWards(list);
        if (list[0]?.name && !bedWard) setBedWard(list[0].name);
      }
      if (bRes.status === 'fulfilled' && bRes.value.data?.success) {
        setBeds(bRes.value.data.data || []);
      }
      if (eRes.status === 'fulfilled' && eRes.value.data?.success) {
        setEquipment(eRes.value.data.data || []);
      }
      if (sRes.status === 'fulfilled' && sRes.value.data?.success) {
        setStaff(sRes.value.data.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, [bedWard]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleCreateWard = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/providers/capacity/wards', {
      name: wardName.trim(),
      description: wardDesc.trim() || undefined,
    });
    setWardModal(false);
    setWardName('');
    setWardDesc('');
    fetchAll();
  };

  const handleDeleteWard = async (id: number) => {
    if (!window.confirm('Delete this ward?')) return;
    await api.delete(`/providers/capacity/wards/${id}`);
    fetchAll();
  };

  const handleCreateBed = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/providers/capacity/beds', {
      ward_name: bedWard.trim(),
      bed_number: bedNumber.trim(),
    });
    setBedModal(false);
    setBedNumber('');
    fetchAll();
  };

  const handleDeleteBed = async (id: number) => {
    if (!window.confirm('Remove this bed?')) return;
    await api.delete(`/providers/capacity/beds/${id}`);
    fetchAll();
  };

  const handleCreateEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/providers/capacity/equipment', {
      name: eqName.trim(),
      category: eqCategory.trim(),
      total_quantity: Number(eqQty) || 0,
    });
    setEqModal(false);
    setEqName('');
    fetchAll();
  };

  const handleDeleteEquipment = async (id: number) => {
    if (!window.confirm('Delete this equipment item?')) return;
    await api.delete(`/providers/capacity/equipment/${id}`);
    fetchAll();
  };

  const handleToggleShift = async (member: any) => {
    const nextStatus = member.shift_status === 'On Duty' ? 'Off Duty' : 'On Duty';
    await api.put(`/providers/capacity/staff/${member.id}/status`, {
      shift_status: nextStatus,
      current_assignment: member.current_assignment || null,
    });
    fetchAll();
  };

  return (
    <div>
      <PageHeader
        title="Hospital Capacity"
        subtitle="Manage wards, individual beds, equipment inventory, and staff duty status."
        action={
          tab === 'wards' ? (
            <>
              <button
                onClick={() => setWardModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-4 w-4 text-[#00A86B]" /> Add Ward
              </button>
              <button
                onClick={() => setBedModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
              >
                <Plus className="h-4 w-4" /> Add Bed
              </button>
            </>
          ) : tab === 'equipment' ? (
            <button
              onClick={() => setEqModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Equipment
            </button>
          ) : null
        }
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Total Beds"
          value={summary.totalBeds ?? beds.length}
          hint={`${summary.availableBeds ?? beds.filter((b) => b.status === 'available').length} available`}
          icon={<BedDouble className="h-5 w-5" />}
          tone="green"
        />
        <StatCard
          label="Wards"
          value={wards.length}
          hint="Configured hospital wards"
          icon={<BedDouble className="h-5 w-5" />}
          tone="sky"
        />
        <StatCard
          label="Equipment Items"
          value={equipment.length}
          hint="Tracked medical equipment"
          icon={<Wrench className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {(
          [
            { key: 'wards', label: `Wards & Beds (${beds.length})` },
            { key: 'equipment', label: `Equipment (${equipment.length})` },
            { key: 'staff', label: `Staff Duty (${staff.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === t.key
                ? 'bg-[#00A86B] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : tab === 'wards' ? (
        <div className="space-y-6">
          {/* Wards list */}
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">Wards ({wards.length})</h2>
            {wards.length === 0 ? (
              <EmptyState
                icon={<BedDouble className="h-6 w-6" />}
                title="No wards configured"
                description="Add a hospital ward first, then add beds inside it."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {wards.map((w) => (
                  <div
                    key={w.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-3"
                  >
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">{w.name}</h3>
                      <p className="text-xs text-slate-500 mt-1">
                        {w.description || 'Hospital ward'}
                      </p>
                      <p className="text-xs font-bold text-[#00A86B] mt-2">
                        {beds.filter((b) => b.ward_name === w.name).length} beds
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteWard(w.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Beds table */}
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 mb-3">Beds ({beds.length})</h2>
            {beds.length === 0 ? (
              <EmptyState
                icon={<BedDouble className="h-6 w-6" />}
                title="No beds added yet"
                description="Add beds to your wards so they can be assigned during inpatient admission."
              />
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Bed #</th>
                      <th className="px-5 py-3">Ward</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {beds.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-bold text-slate-900">{b.bed_number}</td>
                        <td className="px-5 py-3 text-slate-600">{b.ward_name}</td>
                        <td className="px-5 py-3">
                          <StatusBadge
                            label={b.status || 'available'}
                            tone={b.status === 'available' ? 'green' : 'amber'}
                          />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => handleDeleteBed(b.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : tab === 'equipment' ? (
        equipment.length === 0 ? (
          <EmptyState
            icon={<Wrench className="h-6 w-6" />}
            title="No equipment tracked"
            description="Add medical equipment to track available stock."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {equipment.map((eq) => (
              <div
                key={eq.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-3"
              >
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{eq.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{eq.category || 'Equipment'}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <StatusBadge
                      label={eq.status || 'Stocked'}
                      tone={
                        eq.status === 'Critical'
                          ? 'red'
                          : eq.status === 'Running low'
                            ? 'amber'
                            : 'green'
                      }
                    />
                    <span className="text-xs font-bold text-slate-700">
                      Qty: {eq.total_quantity ?? 0}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteEquipment(eq.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )
      ) : staff.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No staff listed"
          description="Affiliated doctors appear here for shift status updates."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Doctor</th>
                <th className="px-5 py-3">Specialty</th>
                <th className="px-5 py-3">Shift Status</th>
                <th className="px-5 py-3 text-right">Toggle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-bold text-slate-900">Dr. {s.full_name}</td>
                  <td className="px-5 py-3 text-slate-600">{s.specialty || '—'}</td>
                  <td className="px-5 py-3">
                    <StatusBadge
                      label={s.shift_status || 'Off Duty'}
                      tone={s.shift_status === 'On Duty' ? 'green' : 'slate'}
                    />
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => handleToggleShift(s)}
                      className="rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                    >
                      Set {s.shift_status === 'On Duty' ? 'Off Duty' : 'On Duty'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Ward Modal */}
      <Modal open={wardModal} onClose={() => setWardModal(false)} title="Add Ward">
        <form onSubmit={handleCreateWard} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Ward Name *</label>
            <input
              value={wardName}
              onChange={(e) => setWardName(e.target.value)}
              required
              placeholder="e.g. General Ward, ICU, Pediatrics"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Description</label>
            <input
              value={wardDesc}
              onChange={(e) => setWardDesc(e.target.value)}
              placeholder="Optional description"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Save Ward
          </button>
        </form>
      </Modal>

      {/* Add Bed Modal */}
      <Modal open={bedModal} onClose={() => setBedModal(false)} title="Add Bed">
        <form onSubmit={handleCreateBed} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Ward *</label>
            {wards.length > 0 ? (
              <select
                value={bedWard}
                onChange={(e) => setBedWard(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              >
                {wards.map((w) => (
                  <option key={w.id} value={w.name}>
                    {w.name}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={bedWard}
                onChange={(e) => setBedWard(e.target.value)}
                required
                placeholder="Ward name"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Bed Number *</label>
            <input
              value={bedNumber}
              onChange={(e) => setBedNumber(e.target.value)}
              required
              placeholder="e.g. B-101"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Add Bed
          </button>
        </form>
      </Modal>

      {/* Add Equipment Modal */}
      <Modal open={eqModal} onClose={() => setEqModal(false)} title="Add Equipment">
        <form onSubmit={handleCreateEquipment} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Equipment Name *
            </label>
            <input
              value={eqName}
              onChange={(e) => setEqName(e.target.value)}
              required
              placeholder="e.g. Oxygen Concentrator"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Category</label>
              <input
                value={eqCategory}
                onChange={(e) => setEqCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Quantity</label>
              <input
                type="number"
                min={0}
                value={eqQty}
                onChange={(e) => setEqQty(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            Save Equipment
          </button>
        </form>
      </Modal>
    </div>
  );
}
