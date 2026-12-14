import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Package, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';

interface PlatformItem {
  id: number;
  service: string;
  type: string;
  cat_a: string | number;
  cat_b: string | number;
  cat_c: string | number;
}

const DEFAULT_TYPES = [
  'Lab',
  'Radiography',
  'Pharmacy',
  'Ambulance',
  'Consultation',
  'doctor_booking',
  'Surgery',
  'Ward',
  'Dental',
  'Optical',
  'Physiotherapy',
];

function formatPrice(value: string | number): string {
  const num = Number(value || 0);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function AdminItemsPage() {
  const [items, setItems] = useState<PlatformItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformItem | null>(null);
  const [service, setService] = useState('');
  const [type, setType] = useState('Lab');
  const [catA, setCatA] = useState('');
  const [catB, setCatB] = useState('');
  const [catC, setCatC] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchItems = useCallback(async () => {
    try {
      const res = await api.get('/admin/items');
      if (res.data?.success) setItems(res.data.data || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const availableTypes = useMemo(() => {
    const set = new Set<string>(['All']);
    items.forEach((i) => {
      if (i.type) set.add(i.type);
    });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesType =
        typeFilter === 'All' || item.type.toLowerCase() === typeFilter.toLowerCase();
      const matchesSearch =
        !q ||
        item.service.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        String(item.id).includes(q);
      return matchesType && matchesSearch;
    });
  }, [items, typeFilter, search]);

  const openCreateModal = () => {
    setEditing(null);
    setService('');
    setType('Lab');
    setCatA('');
    setCatB('');
    setCatC('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (item: PlatformItem) => {
    setEditing(item);
    setService(item.service);
    setType(item.type);
    setCatA(String(item.cat_a));
    setCatB(String(item.cat_b));
    setCatC(String(item.cat_c));
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service.trim() || !type.trim()) {
      setError('Service name and type are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const payload = {
        service: service.trim(),
        type: type.trim(),
        cat_a: catA === '' ? 0 : Number(String(catA).replace(/,/g, '')),
        cat_b: catB === '' ? 0 : Number(String(catB).replace(/,/g, '')),
        cat_c: catC === '' ? 0 : Number(String(catC).replace(/,/g, '')),
      };
      if (editing) {
        await api.put(`/admin/items/${editing.id}`, payload);
      } else {
        await api.post('/admin/items', payload);
      }
      setModalOpen(false);
      fetchItems();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not save item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: PlatformItem) => {
    if (!window.confirm(`Delete "${item.service}" from the central catalog?`)) return;
    await api.delete(`/admin/items/${item.id}`);
    fetchItems();
  };

  return (
    <div>
      <PageHeader
        title="Central Item & Price Catalog"
        subtitle="Manage all hospital services and their Category A, B, and C prices."
        action={
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Item
          </button>
        }
      />

      <div className="mb-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {availableTypes.map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                typeFilter === t
                  ? 'bg-[#00A86B] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service or type..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="No items in central catalog"
          description="Add services like Malaria Test, Ultrasound, or Ambulance with CAT-A, CAT-B, and CAT-C prices."
          action={
            <button
              onClick={openCreateModal}
              className="rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              Add First Item
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5 text-right">CAT-A</th>
                <th className="px-5 py-3.5 text-right">CAT-B</th>
                <th className="px-5 py-3.5 text-right">CAT-C</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-bold text-slate-500">{item.id}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{item.service}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge label={item.type === 'doctor_booking' ? 'Doctor Booking' : item.type} tone="green" />
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                    {formatPrice(item.cat_a)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                    {formatPrice(item.cat_b)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-slate-800">
                    {formatPrice(item.cat_c)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(item)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-[#ECFDF5] hover:text-[#00A86B] cursor-pointer"
                        title="Edit item & prices"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        title="Delete item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Item — ${editing.service}` : 'Add Central Item'}
        subtitle="Set the service name, type, and pricing for CAT-A, CAT-B, and CAT-C."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Service *</label>
              <input
                value={service}
                onChange={(e) => setService(e.target.value)}
                required
                placeholder="e.g. Malaria Test"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Department / Type *</label>
              <select
                value={DEFAULT_TYPES.includes(type) ? type : '__custom__'}
                onChange={(e) => {
                  if (e.target.value === '__custom__') {
                    setType('');
                  } else {
                    setType(e.target.value);
                  }
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              >
                {DEFAULT_TYPES.map((t) => (
                  <option key={t} value={t}>{t === 'doctor_booking' ? 'Doctor Booking' : t}</option>
                ))}
                <option value="__custom__">Other (Custom)...</option>
              </select>
              {!DEFAULT_TYPES.includes(type) && (
                <input
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  required
                  placeholder="Enter department name"
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">CAT-A *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={catA}
                onChange={(e) => setCatA(e.target.value)}
                required
                placeholder="25000.00"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">CAT-B *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={catB}
                onChange={(e) => setCatB(e.target.value)}
                required
                placeholder="35000.00"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">CAT-C *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={catC}
                onChange={(e) => setCatC(e.target.value)}
                required
                placeholder="40000.00"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {saving ? 'Saving...' : editing ? 'Update Item' : 'Save Item'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
