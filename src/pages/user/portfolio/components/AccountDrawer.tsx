import { useState } from 'react';
import type React from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import SideDrawer from './SideDrawer';
import InstitutionMark from './InstitutionMark';
import { INSTITUTION_GROUPS, OTHER_INSTITUTION, detectInstitution, findInstitution } from '../institutions';
import {
  ACCOUNT_TYPES, API, apiErrorMessage, CATEGORIES_BY_TYPE, OTHER_CATEGORY, TYPE_LABEL, authHeaders, badgeStyle, isCashType,
  type AccountType, type PortfolioItem,
} from '../portfolio.config';

interface AccountDrawerProps {
  account: PortfolioItem | null; // null = crear
  existingTags: string[];
  onSaved: () => Promise<void>;
  onClose: () => void;
}

const inputCls = 'w-full bg-surface-base border border-surface-border text-white rounded-lg px-4 py-2 focus:outline-none focus:border-brand-green';
const labelCls = 'block text-text-secondary text-sm font-medium mb-1';

const firstCategory = (type: AccountType) => {
  const first = CATEGORIES_BY_TYPE[type][0];
  return first === OTHER_CATEGORY ? '' : first;
};

// Institución guardada → opción del catálogo u "Otra..."; sin guardar (cuentas antiguas) se intenta detectar por el nombre
function initialInstitution(account: PortfolioItem) {
  if (account.institution) {
    const known = findInstitution(account.institution);
    return known
      ? { institution: known.name, customInstitution: '' }
      : { institution: OTHER_INSTITUTION, customInstitution: account.institution };
  }
  return { institution: detectInstitution(account.name)?.name ?? '', customInstitution: '' };
}

function initialForm(account: PortfolioItem | null) {
  if (!account) {
    return {
      type: 'FIXED_INCOME' as AccountType, category: firstCategory('FIXED_INCOME'), customCategory: '',
      institution: '', customInstitution: '', name: '', tag: '', color: '#10B981', deposited: '', realValue: '',
    };
  }
  // Categoría fuera del catálogo del tipo → se edita como "Otro..."
  const known = CATEGORIES_BY_TYPE[account.type]?.includes(account.category);
  return {
    type: account.type,
    category: known ? account.category : OTHER_CATEGORY,
    customCategory: known ? '' : account.category,
    ...initialInstitution(account),
    name: account.name,
    tag: account.tag ?? '',
    color: account.color ?? '#10B981',
    deposited: '',
    realValue: '',
  };
}

export default function AccountDrawer({ account, existingTags, onSaved, onClose }: AccountDrawerProps) {
  const isEdit = account !== null;
  const [form, setForm] = useState(() => initialForm(account));
  const [accountStatus, setAccountStatus] = useState<'new' | 'existing'>('new');
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<typeof form>) => setForm((p) => ({ ...p, ...patch }));
  const isCustomCategory = form.category === OTHER_CATEGORY;
  const isCustomInstitution = form.institution === OTHER_INSTITUTION;
  const institution = isCustomInstitution ? form.customInstitution.trim() : form.institution;
  const isCash = isCashType(form.type);

  const handleSubmit = async (e: React.FormEvent, close: () => void) => {
    e.preventDefault();
    const category = isCustomCategory ? form.customCategory.trim() : form.category;
    if (!category) { toast.error('Indica la categoría'); return; }
    if (!institution) { toast.error('Indica la institución'); return; }

    const payload: Record<string, unknown> = {
      // Sin alias, la cuenta se llama como la institución
      name: form.name.trim() || institution,
      institution,
      category,
      type: form.type,
      color: form.color,
      tag: form.tag.trim() || null,
    };
    if (!isEdit && accountStatus === 'existing') {
      payload.deposited = parseFloat(form.deposited) || 0;
      payload.realValue = isCash ? 0 : parseFloat(form.realValue) || 0;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await axios.patch(`${API}/financial-accounts/${account.id}`, payload, authHeaders());
        toast.success('Cuenta actualizada');
      } else {
        await axios.post(`${API}/financial-accounts`, payload, authHeaders());
        toast.success('Cuenta registrada correctamente');
      }
      await onSaved();
      close();
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Error al guardar la cuenta'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SideDrawer
      title={isEdit ? 'Editar Cuenta' : 'Nueva Cuenta'}
      subtitle={isEdit ? account.name : 'Agrega una cuenta a tu portafolio'}
      onClose={onClose}
    >
      {(close) => (
        <form onSubmit={(e) => void handleSubmit(e, close)} className="space-y-4">
          {!isEdit && (
            <div className="flex bg-surface-base rounded-lg p-1 border border-surface-border">
              {(['new', 'existing'] as const).map((s) => (
                <button key={s} type="button" onClick={() => setAccountStatus(s)}
                  className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${accountStatus === s ? 'bg-brand-green text-white shadow' : 'text-text-secondary hover:text-white'}`}>
                  {s === 'new' ? 'Cuenta nueva (en ceros)' : 'Ya tengo saldo'}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className={labelCls}>Tipo de cuenta</label>
            <select value={form.type}
              onChange={(e) => {
                const type = e.target.value as AccountType;
                set({ type, category: firstCategory(type), customCategory: '' });
              }}
              className={inputCls}>
              {ACCOUNT_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
            </select>
          </div>

          <div>
            <label className={labelCls}>Categoría</label>
            <select value={form.category} onChange={(e) => set({ category: e.target.value, customCategory: '' })} className={inputCls}>
              {firstCategory(form.type) === '' && <option value="" disabled>Selecciona…</option>}
              {CATEGORIES_BY_TYPE[form.type].map((cat) => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            {isCustomCategory && (
              <input type="text" placeholder="Escribe la categoría..." required
                value={form.customCategory}
                onChange={(e) => set({ customCategory: e.target.value })}
                className={`${inputCls} mt-2 border-brand-green/50`} />
            )}
          </div>

          <div>
            <label className={labelCls}>Institución</label>
            <div className="flex items-center gap-2">
              {institution && <InstitutionMark name={institution} size={36} />}
              <select value={form.institution} required
                onChange={(e) => set({ institution: e.target.value, customInstitution: '' })} className={inputCls}>
                <option value="" disabled>Selecciona…</option>
                {INSTITUTION_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.items.map((i) => <option key={i.name} value={i.name}>{i.name}</option>)}
                  </optgroup>
                ))}
                <option value={OTHER_INSTITUTION}>Otra...</option>
              </select>
            </div>
            {isCustomInstitution && (
              <input type="text" placeholder="Escribe la institución..." required maxLength={60}
                value={form.customInstitution}
                onChange={(e) => set({ customInstitution: e.target.value })}
                className={`${inputCls} mt-2 border-brand-green/50`} />
            )}
          </div>

          <div>
            <label className={labelCls}>Nombre / alias <span className="text-text-muted font-normal">(opcional)</span></label>
            <input type="text" placeholder={institution ? `Ej. ${institution} Débito` : 'Ej. Débito nómina'} value={form.name}
              onChange={(e) => set({ name: e.target.value })} className={inputCls} />
          </div>

          <div>
            <label className={labelCls}>Etiqueta / Proyecto <span className="text-text-muted font-normal">(opcional)</span></label>
            <input type="text" placeholder="Ej. Personal, DigiTutos" maxLength={40} list="portfolio-tags"
              value={form.tag} onChange={(e) => set({ tag: e.target.value })} className={inputCls} />
            <datalist id="portfolio-tags">
              {existingTags.map((t) => <option key={t} value={t} />)}
            </datalist>
          </div>

          <div>
            <label className={labelCls}>Color del badge</label>
            <div className="flex items-center gap-3">
              <input type="color" value={form.color} onChange={(e) => set({ color: e.target.value })}
                className="h-9 w-14 rounded cursor-pointer bg-surface-base border border-surface-border p-0.5" />
              <span className="px-3 py-1 rounded-full text-xs font-bold border" style={badgeStyle(form.color)}>
                {TYPE_LABEL[form.type]}
              </span>
            </div>
          </div>

          {!isEdit && accountStatus === 'existing' && (
            <div className={`pt-4 border-t border-surface-border ${isCash ? '' : 'grid grid-cols-2 gap-4'}`}>
              <div>
                <label className={labelCls}>Depositado inicial</label>
                <input type="number" step="0.01" min="0" required value={form.deposited}
                  onChange={(e) => set({ deposited: e.target.value })} className={inputCls} />
              </div>
              {isCash ? (
                <p className="text-xs text-text-muted mt-2">En cuentas corrientes el Valor Real siempre es igual al Depositado.</p>
              ) : (
                <div>
                  <label className={labelCls}>Valor real actual</label>
                  <input type="number" step="0.01" min="0" required value={form.realValue}
                    onChange={(e) => set({ realValue: e.target.value })} className={inputCls} />
                </div>
              )}
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={close}
              className="flex-1 bg-surface-elevated hover:bg-surface-elevated/70 text-white py-2.5 rounded-xl transition-colors font-medium">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 bg-brand-green hover:bg-brand-green-light disabled:opacity-50 text-white py-2.5 rounded-xl transition-all font-bold shadow-lg shadow-brand-green/20">
              {saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Guardar cuenta'}
            </button>
          </div>
        </form>
      )}
    </SideDrawer>
  );
}
