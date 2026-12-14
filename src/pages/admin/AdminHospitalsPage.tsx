import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2,
  CheckCircle2,
  Search,
  Package,
  Clock,
  Layers,
  Plus,
  Pencil,
  Trash2,
} from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatCard, StatusBadge, EmptyState, Modal } from '../../components/ui/UiPrimitives';

interface HospitalRow {
  id: number;
  user_id: number;
  facility_name: string;
  facility_type?: string | null;
  city?: string | null;
  state?: string | null;
  review_status: 'pending' | 'approved' | 'rejected';
  price_category: 'A' | 'B' | 'C';
}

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

export default function AdminHospitalsPage({ allowCatalogEditing = true }: { allowCatalogEditing?: boolean }) {
  const [activeTab, setActiveTab] = useState<'hospitals' | 'items'>('hospitals');

  // Hospitals state
  const [hospitals, setHospitals] = useState<HospitalRow[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(true);
  const [hospitalSearch, setHospitalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedHospital, setSelectedHospital] = useState<HospitalRow | null>(null);
  const [status, setStatus] = useState<'approved' | 'pending' | 'rejected'>('approved');
  const [category, setCategory] = useState<'A' | 'B' | 'C'>('A');
  const [savingHospital, setSavingHospital] = useState(false);

  // Items state
  const [items, setItems] = useState<PlatformItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemSearch, setItemSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PlatformItem | null>(null);
  const [service, setService] = useState('');
  const [type, setType] = useState('Lab');
  const [catA, setCatA] = useState('');
  const [catB, setCatB] = useState('');
  const [catC, setCatC] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [itemError, setItemError] = useState('');

  const fetchHospitals = useCallback(async () => {
    try {
      const res = await api.get('/admin/hospitals');
      if (res.data?.success) setHospitals(res.data.data || []);
    } finally {
      setLoadingHospitals(false);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    try {
      const res = await api.get('/admin/items');
      if (res.data?.success) setItems(res.data.data || []);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  useEffect(() => {
    fetchHospitals();
    if (allowCatalogEditing) fetchItems();
  }, [fetchHospitals, fetchItems, allowCatalogEditing]);

  const stats = useMemo(() => {
    const pending = hospitals.filter((h) => h.review_status === 'pending').length;
    const approved = hospitals.filter((h) => h.review_status === 'approved').length;
    const catA = hospitals.filter((h) => (h.price_category || 'A') === 'A').length;
    const catB = hospitals.filter((h) => h.price_category === 'B').length;
    const catC = hospitals.filter((h) => h.price_category === 'C').length;
    return { pending, approved, catA, catB, catC };
  }, [hospitals]);

  const filteredHospitals = useMemo(() => {
    const q = hospitalSearch.trim().toLowerCase();
    return hospitals.filter((h) => {
      if (statusFilter !== 'all' && h.review_status !== statusFilter) return false;
      if (!q) return true;
      return (
        (h.facility_name || '').toLowerCase().includes(q) ||
        (h.city || '').toLowerCase().includes(q) ||
        (h.state || '').toLowerCase().includes(q)
      );
    });
  }, [hospitals, statusFilter, hospitalSearch]);

  const availableTypes = useMemo(() => {
    const set = new Set<string>(['All']);
    items.forEach((i) => {
      if (i.type) set.add(i.type);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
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
  }, [items, typeFilter, itemSearch]);

  const openHospitalModal = (h: HospitalRow) => {
    setSelectedHospital(h);
    setStatus(h.review_status === 'rejected' ? 'rejected' : 'approved');
    setCategory(h.price_category || 'A');
  };

  const handleSaveHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHospital) return;
    setSavingHospital(true);
    try {
      await api.patch(`/admin/hospitals/${selectedHospital.user_id}/approve`, {
        review_status: status,
        price_category: category,
      });
      setSelectedHospital(null);
      fetchHospitals();
    } finally {
      setSavingHospital(false);
    }
  };

  const openCreateItem = () => {
    setEditingItem(null);
    setService('');
    setType('Lab');
    setCatA('');
    setCatB('');
    setCatC('');
    setItemError('');
    setItemModalOpen(true);
  };

  const openEditItem = (item: PlatformItem) => {
    setEditingItem(item);
    setService(item.service);
    setType(item.type);
    setCatA(String(item.cat_a));
    setCatB(String(item.cat_b));
    setCatC(String(item.cat_c));
    setItemError('');
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service.trim() || !type.trim()) {
      setItemError('Service name and type are required.');
      return;
    }
    setItemError('');
    setSavingItem(true);
    try {
      const payload = {
        service: service.trim(),
        type: type.trim(),
        cat_a: catA === '' ? 0 : Number(String(catA).replace(/,/g, '')),
        cat_b: catB === '' ? 0 : Number(String(catB).replace(/,/g, '')),
        cat_c: catC === '' ? 0 : Number(String(catC).replace(/,/g, '')),
      };
      if (editingItem) {
        await api.put(`/admin/items/${editingItem.id}`, payload);
      } else {
        await api.post('/admin/items', payload);
      }
      setItemModalOpen(false);
      fetchItems();
    } catch (err: any) {
      setItemError(err?.response?.data?.message || 'Could not save item.');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (item: PlatformItem) => {
    if (!window.confirm(`Delete "${item.service}" from the central catalog?`)) return;
    await api.delete(`/admin/items/${item.id}`);
    fetchItems();
  };

  return (
    <div>
      <PageHeader
        title="Platform Admin Dashboard"
        subtitle={allowCatalogEditing
          ? 'Approve hospitals, assign pricing categories (CAT-A, CAT-B, CAT-C), and manage the central price catalog.'
          : 'Review hospital applications, assign pricing categories (CAT-A, CAT-B, CAT-C), and approve or reject facilities.'}
        action={allowCatalogEditing ? (
          activeTab === 'items' ? (
            <button
              onClick={openCreateItem}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Central Item
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('items')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#00A86B] px-4 py-2 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
            >
              <Package className="h-4 w-4" /> Manage Items ({items.length})
            </button>
          )
        ) : undefined}
      />

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Hospitals"
          value={hospitals.length}
          hint={`${stats.approved} approved`}
          icon={<Building2 className="h-5 w-5" />}
          tone="green"
          onClick={() => {
            setActiveTab('hospitals');
            setStatusFilter('all');
          }}
        />
        <StatCard
          label="Pending Approvals"
          value={stats.pending}
          hint={stats.pending > 0 ? 'Awaiting review & tier' : 'All reviewed'}
          icon={<Clock className="h-5 w-5" />}
          tone={stats.pending > 0 ? 'amber' : 'green'}
          onClick={() => {
            setActiveTab('hospitals');
            setStatusFilter('pending');
          }}
        />
        {allowCatalogEditing && <StatCard
          label="Central Catalog Items"
          value={items.length}
          hint="Shared across all hospitals"
          icon={<Package className="h-5 w-5" />}
          tone="sky"
          onClick={() => setActiveTab('items')}
        />}
        <StatCard
          label="Category Split"
          value={`${stats.catA} / ${stats.catB} / ${stats.catC}`}
          hint="CAT-A · CAT-B · CAT-C"
          icon={<Layers className="h-5 w-5" />}
          tone="slate"
        />
      </div>

      {/* Main Dashboard Tabs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex gap-2">
          {allowCatalogEditing && <button
            onClick={() => setActiveTab('hospitals')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'hospitals'
                ? 'bg-[#00A86B] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Hospitals &amp; Approvals ({hospitals.length})
          </button>}
          <button
            onClick={() => setActiveTab('items')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              activeTab === 'items'
                ? 'bg-[#00A86B] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Package className="h-4 w-4" />
            Central Item &amp; Price Catalog ({items.length})
          </button>
        </div>
      </div>

      {/* TAB 1: HOSPITALS */}
      {activeTab === 'hospitals' ? (
        <>
          <div className="mb-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(['all', 'pending', 'approved', 'rejected'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize cursor-pointer ${
                    statusFilter === s
                      ? 'bg-[#065F46] text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={hospitalSearch}
                onChange={(e) => setHospitalSearch(e.target.value)}
                placeholder="Search hospital or city..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
              />
            </div>
          </div>

          {loadingHospitals ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
            </div>
          ) : filteredHospitals.length === 0 ? (
            <EmptyState
              icon={<Building2 className="h-6 w-6" />}
              title="No hospitals found"
              description="Registered hospitals awaiting approval or category assignment will appear here."
            />
          ) : allowCatalogEditing ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
                  <tr>
                    <th className="px-5 py-3.5">Hospital</th>
                    <th className="px-5 py-3.5">Location</th>
                    <th className="px-5 py-3.5">Approval Status</th>
                    <th className="px-5 py-3.5">Price Category</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHospitals.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900">{h.facility_name}</p>
                        <p className="text-xs text-slate-500">{h.facility_type || 'Hospital'}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {[h.city, h.state].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge
                          label={h.review_status}
                          tone={
                            h.review_status === 'approved'
                              ? 'green'
                              : h.review_status === 'pending'
                                ? 'amber'
                                : 'red'
                          }
                        />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge label={`CAT-${h.price_category || 'A'}`} tone="sky" />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => openHospitalModal(h)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#065F46] hover:bg-[#D1FAE5] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#00A86B]" />
                          {h.review_status === 'pending' ? 'Approve & Assign' : 'Manage'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </>
      ) : (
        /* TAB 2: CENTRAL ITEMS */
        <>
          <div className="mb-4 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {availableTypes.map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    typeFilter === t
                      ? 'bg-[#065F46] text-white'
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
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Search service or type..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 py-2 text-xs focus:border-[#00A86B] focus:outline-none"
              />
            </div>
          </div>

          {loadingItems ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#A7F3D0] border-t-[#00A86B]" />
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No items in central catalog"
              description="Add services like Malaria Test, Ultrasound, or Ambulance with CAT-A, CAT-B, and CAT-C prices."
              action={
                <button
                  onClick={openCreateItem}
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
                  {filteredItems.map((item) => (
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
                            onClick={() => openEditItem(item)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-[#ECFDF5] hover:text-[#00A86B] cursor-pointer"
                            title="Edit item & prices"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item)}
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
        </>
      )}

      {/* Hospital Approval & Category Modal */}
      <Modal
        open={Boolean(selectedHospital)}
        onClose={() => setSelectedHospital(null)}
        title={`Manage — ${selectedHospital?.facility_name || ''}`}
        subtitle="Set approval status and assign the hospital's pricing category (CAT-A, CAT-B, or CAT-C)."
      >
        <form onSubmit={handleSaveHospital} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Approval Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#00A86B] focus:outline-none"
            >
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Assigned Price Category
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['A', 'B', 'C'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl border py-2.5 text-xs font-extrabold cursor-pointer ${
                    category === cat
                      ? 'border-[#00A86B] bg-[#ECFDF5] text-[#065F46]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  CAT-{cat}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingHospital}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {savingHospital ? 'Saving...' : 'Save Hospital Settings'}
          </button>
        </form>
      </Modal>

      {/* Central Item Add / Edit Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? `Edit Item — ${editingItem.service}` : 'Add Central Item'}
        subtitle="Set the service name, type, and pricing for CAT-A, CAT-B, and CAT-C."
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          {itemError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {itemError}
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
            disabled={savingItem}
            className="w-full rounded-xl bg-[#00A86B] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#008F5B] cursor-pointer"
          >
            {savingItem ? 'Saving...' : editingItem ? 'Update Item' : 'Save Item'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
