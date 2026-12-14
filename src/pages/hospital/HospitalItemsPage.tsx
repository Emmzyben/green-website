import React, { useState, useEffect, useMemo } from 'react';
import { Package, Search } from 'lucide-react';
import api from '../../api/client';
import { PageHeader, StatusBadge, EmptyState } from '../../components/ui/UiPrimitives';

interface ProviderItem {
  id: number;
  service: string;
  type: string;
  price: string | number;
}

function formatPrice(value: string | number): string {
  const num = Number(value || 0);
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function HospitalItemsPage() {
  const [items, setItems] = useState<ProviderItem[]>([]);
  const [category, setCategory] = useState<string>('A');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    api
      .get('/providers/items')
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setItems(res.data.data.items || []);
          setCategory(res.data.data.price_category || 'A');
        }
      })
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <div>
      <PageHeader
        title="Service Price List"
        subtitle="Hospital service prices assigned to your facility's category by the platform admin."
        action={
          <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-1.5 text-xs font-extrabold text-[#065F46]">
            Assigned Tier: Category {category}
          </span>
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
          title="No items available"
          description="Central service prices added by the platform admin will appear here for your assigned category."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="px-5 py-3.5">ID</th>
                <th className="px-5 py-3.5">Service</th>
                <th className="px-5 py-3.5">Type</th>
                <th className="px-5 py-3.5 text-right">CAT-{category} Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-bold text-slate-500">{item.id}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{item.service}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge label={item.type} tone="green" />
                  </td>
                  <td className="px-5 py-3.5 text-right font-bold tabular-nums text-[#065F46]">
                    {formatPrice(item.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
