import React, { useMemo, useState } from 'react';
import {
  DEFAULT_PAGE_SIZE,
  isLowStock,
  paginateAndFilter,
  type PackWeightGrams,
  type SnackCategory,
  type SnackItem,
} from '@jaydev/domain';
import { formatInr, formatWeight, type TranslationDictionary } from '@jaydev/i18n';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { SearchPaginationBar } from '../../components/common/SearchPaginationBar';
import { getSnackPhotoUrl, SNACK_CATEGORY_LABELS } from '../../services/stitchAssets';

export interface NewSnackPayload {
  code: string;
  name: string;
  category: SnackCategory;
  packWeightGrams: PackWeightGrams;
  unitPriceInr: number;
  availableStockKg: number;
  lowStockThresholdKg: number;
}

interface Props {
  t: TranslationDictionary;
  snacks: SnackItem[];
  onQuickRestock: (snackId: string, addKg: number) => void;
  onAddSnack: (payload: NewSnackPayload) => Promise<boolean>;
  onUpdateSnack: (
    snackId: string,
    patch: { unitPriceInr?: number; lowStockThresholdKg?: number; availableStockKg?: number }
  ) => Promise<boolean>;
  onRefresh: () => void;
}

const CATEGORIES: Array<{ id: 'all' | SnackCategory; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'sev', label: 'Sev' },
  { id: 'chawana_mix', label: 'Chawana Mix' },
  { id: 'tumtum_kurkure', label: 'Tumtum & Kurkure' },
  { id: 'chakri_gathiya', label: 'Chakri & Gathiya' },
  { id: 'wafers', label: 'Wafers' },
];

export const InventoryPage: React.FC<Props> = ({
  t,
  snacks,
  onQuickRestock,
  onAddSnack,
  onUpdateSnack,
  onRefresh,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | SnackCategory>('all');
  const [page, setPage] = useState(1);

  // Add New Snack modal state
  const [addOpen, setAddOpen] = useState(false);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<SnackCategory>('sev');
  const [formWeight, setFormWeight] = useState<PackWeightGrams>(500);
  const [formPrice, setFormPrice] = useState('120');
  const [formStock, setFormStock] = useState('25');
  const [formMinStock, setFormMinStock] = useState('10');
  const [saving, setSaving] = useState(false);

  // Edit Snack modal state
  const [editing, setEditing] = useState<SnackItem | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editThreshold, setEditThreshold] = useState('');

  const filteredByCategory = useMemo(
    () => (category === 'all' ? snacks : snacks.filter((s) => s.category === category)),
    [snacks, category]
  );

  const paged = useMemo(
    () =>
      paginateAndFilter(
        filteredByCategory,
        query,
        (s, q) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q),
        page,
        DEFAULT_PAGE_SIZE
      ),
    [filteredByCategory, query, page]
  );

  const totalStockKg = snacks.reduce((sum, s) => sum + s.availableStockKg, 0);
  const lowCount = snacks.filter((s) => isLowStock(s)).length;

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCode.trim() || !formName.trim()) return;
    setSaving(true);
    const ok = await onAddSnack({
      code: formCode.trim().toUpperCase(),
      name: formName.trim(),
      category: formCategory,
      packWeightGrams: formWeight,
      unitPriceInr: Number(formPrice) || 100,
      availableStockKg: Number(formStock) || 10,
      lowStockThresholdKg: Number(formMinStock) || 10,
    });
    setSaving(false);
    if (ok) {
      setAddOpen(false);
      setFormCode('');
      setFormName('');
    }
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const ok = await onUpdateSnack(editing.id, {
      unitPriceInr: Number(editPrice) || editing.unitPriceInr,
      lowStockThresholdKg: Number(editThreshold) || editing.lowStockThresholdKg,
    });
    setSaving(false);
    if (ok) setEditing(null);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">{t.navInventory}</h1>
          <p className="text-sm opacity-75">
            {snacks.length} varieties • {totalStockKg.toFixed(1)} kg total stock •{' '}
            <span className={lowCount > 0 ? 'font-semibold text-red-600' : 'text-emerald-700'}>
              {lowCount} low stock
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
          style={{ backgroundColor: 'var(--jn-primary)' }}
        >
          <MaterialIcon name="add_box" size={18} />
          <span>{t.addNewSnack}</span>
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                setPage(1);
              }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                active ? 'text-white shadow-sm' : 'opacity-80 hover:opacity-100'
              }`}
              style={{
                backgroundColor: active ? 'var(--jn-primary)' : 'var(--jn-surface-lowest)',
                borderColor: active ? 'var(--jn-primary)' : 'var(--jn-outline)',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      <SearchPaginationBar
        query={query}
        onQueryChange={(v) => {
          setQuery(v);
          setPage(1);
        }}
        placeholder="Search snacks by name or code..."
        page={paged.page}
        totalPages={paged.totalPages}
        totalCount={paged.totalCount}
        onPrev={() => setPage((p) => Math.max(1, p - 1))}
        onNext={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
        onRefresh={onRefresh}
      />

      <div
        className="max-h-[65vh] overflow-auto scroll-smooth rounded-2xl border"
        style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
      >
        <table className="w-full text-left text-sm">
          <thead
            className="sticky top-0 z-10 border-b text-xs uppercase opacity-90"
            style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
          >
            <tr>
              <th className="px-4 py-3">Snack Variety</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Pack Size</th>
              <th className="px-4 py-3 text-right">Wholesale Rate</th>
              <th className="px-4 py-3 text-right">Main Stock</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {paged.items.map((snack) => {
              const low = isLowStock(snack);
              const pct = Math.min(100, Math.round((snack.availableStockKg / Math.max(snack.lowStockThresholdKg * 3, 30)) * 100));
              return (
                <tr
                  key={snack.id}
                  className="border-b transition-colors last:border-none hover:bg-black/[0.02]"
                  style={{ borderColor: 'var(--jn-outline)' }}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={getSnackPhotoUrl(snack.category)}
                        alt={snack.name}
                        className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-sm"
                      />
                      <div>
                        <p className="font-semibold leading-tight">{snack.name}</p>
                        <p className="font-mono-num text-xs opacity-65">{snack.code}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium opacity-80">
                    {SNACK_CATEGORY_LABELS[snack.category]}
                  </td>
                  <td className="font-mono-num px-4 py-3">{formatWeight(snack.packWeightGrams)}</td>
                  <td className="font-mono-num px-4 py-3 text-right font-semibold">
                    {formatInr(snack.unitPriceInr)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-col items-end gap-1">
                      <span className="font-mono-num font-semibold">
                        {snack.availableStockKg} kg
                        {low && (
                          <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                            LOW
                          </span>
                        )}
                      </span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-black/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: low ? '#BA1A1A' : 'var(--jn-primary)',
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(snack);
                          setEditPrice(String(snack.unitPriceInr));
                          setEditThreshold(String(snack.lowStockThresholdKg));
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                        style={{ borderColor: 'var(--jn-outline)' }}
                      >
                        <MaterialIcon name="edit" size={14} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickRestock(snack.id, 10)}
                        className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: 'var(--jn-primary)' }}
                      >
                        <MaterialIcon name="add" size={14} />
                        <span>+10 kg</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add New Snack Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={submitAdd}
            className="w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl"
            style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl">{t.addNewSnack}</h2>
              <button type="button" onClick={() => setAddOpen(false)}>
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold">
                Code
                <input
                  required
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                  placeholder="JN-SEV-05"
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
                />
              </label>
              <label className="text-xs font-semibold">
                Category
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as SnackCategory)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
                >
                  <option value="sev">Sev</option>
                  <option value="chawana_mix">Chawana Mix</option>
                  <option value="tumtum_kurkure">Tumtum &amp; Kurkure</option>
                  <option value="chakri_gathiya">Chakri &amp; Gathiya</option>
                  <option value="wafers">Wafers</option>
                </select>
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Snack Name
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Masala Ratlami Sev"
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-xs font-semibold">
                Pack Size
                <select
                  value={formWeight}
                  onChange={(e) => setFormWeight(Number(e.target.value) as PackWeightGrams)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
                >
                  <option value={250}>250 g</option>
                  <option value={500}>500 g</option>
                  <option value={1000}>1 kg</option>
                  <option value={5000}>5 kg</option>
                </select>
              </label>
              <label className="text-xs font-semibold">
                Rate (₹)
                <input
                  type="number"
                  min={1}
                  required
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
                />
              </label>
              <label className="text-xs font-semibold">
                Stock (kg)
                <input
                  type="number"
                  min={0}
                  required
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                  style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
                />
              </label>
            </div>
            <label className="block text-xs font-semibold">
              Low-Stock Alert Threshold (kg)
              <input
                type="number"
                min={0}
                value={formMinStock}
                onChange={(e) => setFormMinStock(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--jn-outline)' }}
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--jn-primary)' }}
              >
                {saving ? 'Saving...' : 'Save Snack'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Rate / Threshold Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={submitEdit}
            className="w-full max-w-sm space-y-4 rounded-2xl border p-6 shadow-xl"
            style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg">Edit {editing.name}</h2>
              <button type="button" onClick={() => setEditing(null)}>
                <MaterialIcon name="close" size={20} />
              </button>
            </div>
            <label className="block text-xs font-semibold">
              Wholesale Rate per Pack (₹)
              <input
                type="number"
                min={1}
                required
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
              />
            </label>
            <label className="block text-xs font-semibold">
              Low-Stock Alert Threshold (kg)
              <input
                type="number"
                min={0}
                required
                value={editThreshold}
                onChange={(e) => setEditThreshold(e.target.value)}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                style={{ background: 'var(--jn-surface-low)', borderColor: 'var(--jn-outline)' }}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: 'var(--jn-outline)' }}
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--jn-primary)' }}
              >
                {saving ? 'Updating...' : 'Update Snack'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
