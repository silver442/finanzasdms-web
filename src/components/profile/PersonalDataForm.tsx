import { useId, useState, type ReactNode } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Check, CheckCircle2, Loader2, Save, UserRound } from 'lucide-react';
import { API, apiError, authHeaders } from '../investor/investorTypes';
import { CLABE_BANK_CODES } from '../../utils/clabeBanks';
import {
  COUNTRIES, HOUSING_OPTIONS, MARITAL_OPTIONS, ageError, monthlyAmountError, stateLabelFor, stateOptionsFor,
  type SavedProfile,
} from '../../utils/profileOptions';

const FIELDS = [
  'phone', 'country', 'state', 'age', 'maritalStatus', 'employer', 'jobTitle', 'hasCreditCard',
  'income', 'expenses', 'housingStatus', 'clabe',
] as const;
type Field = (typeof FIELDS)[number];
type Form = Record<Field, string>;

// Se pueden dejar vacíos aunque ya estuvieran guardados
const CLEARABLE: Field[] = ['employer', 'clabe'];

const inputCls =
  'w-full bg-surface-base border text-white rounded-lg px-4 py-3 focus:outline-none transition-colors placeholder:text-text-muted disabled:opacity-40';
const groupTitleCls = 'text-xs font-bold text-text-secondary uppercase tracking-wider mb-4';

function toForm(p: SavedProfile): Form {
  const text = (v: string | number | null | undefined) => (v == null ? '' : String(v));
  return {
    phone: text(p.phone),
    country: text(p.country),
    state: text(p.state),
    age: text(p.age),
    maritalStatus: text(p.maritalStatus),
    employer: text(p.employer),
    jobTitle: text(p.jobTitle),
    hasCreditCard: p.hasCreditCard == null ? '' : p.hasCreditCard ? 'si' : 'no',
    income: text(p.income),
    expenses: text(p.expenses),
    housingStatus: text(p.housingStatus),
    clabe: text(p.clabe),
  };
}

function toPayloadValue(field: Field, value: string): string | number | boolean | null {
  if (field === 'age' || field === 'income' || field === 'expenses') return Number(value);
  if (field === 'hasCreditCard') return value === 'si';
  return value.trim() || null;
}

function fieldError(field: Field, form: Form, saved: Form): string | null {
  const value = form[field].trim();
  if (value === '') {
    return saved[field] !== '' && !CLEARABLE.includes(field) ? 'Este dato no puede quedar vacío' : null;
  }
  switch (field) {
    case 'phone':    return /^\d{10}$/.test(value) ? null : 'Debe tener 10 dígitos';
    case 'clabe':    return /^\d{18}$/.test(value) ? null : `Debe tener 18 dígitos (llevas ${value.length})`;
    case 'age':      return ageError(value);
    case 'income':
    case 'expenses': return monthlyAmountError(value);
    default:         return null;
  }
}

function FieldRow({ id, label, optional, error, hint, children }: {
  id: string; label: string; optional?: boolean; error: string | null; hint?: ReactNode; children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-text-primary font-medium mb-1.5">
        {label} {optional && <span className="text-text-muted font-normal">(opcional)</span>}
      </label>
      {children}
      {error ? <p id={`${id}-error`} className="text-xs text-red-400 mt-1">{error}</p> : hint}
    </div>
  );
}

interface PersonalDataFormProps {
  profile: SavedProfile;
  onSaved: (profile: SavedProfile) => void;
}

// "Mis Datos Personales y Financieros" (PATCH /users/me/profile): solo envía los campos que cambiaron
export default function PersonalDataForm({ profile, onSaved }: PersonalDataFormProps) {
  const uid = useId();
  const [form, setForm] = useState<Form>(() => toForm(profile));
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const saved = toForm(profile);
  const changed = FIELDS.filter((f) => form[f].trim() !== saved[f].trim());
  const errors = Object.fromEntries(FIELDS.map((f) => [f, fieldError(f, form, saved)])) as Record<Field, string | null>;
  const isDirty = changed.length > 0;
  const canSave = isDirty && !isSaving && changed.every((f) => !errors[f]);

  const set = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setJustSaved(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setIsSaving(true);
    try {
      const payload = Object.fromEntries(changed.map((f) => [f, toPayloadValue(f, form[f])]));
      const { data } = await axios.patch<SavedProfile>(`${API}/users/me/profile`, payload, { headers: authHeaders() });
      onSaved(data);
      setForm(toForm(data));
      setJustSaved(true);
      toast.success('Tus datos se guardaron');
    } catch (err) {
      toast.error(apiError(err, 'No se pudieron guardar tus datos'));
    } finally {
      setIsSaving(false);
    }
  };

  // Atributos comunes de cada control
  const control = (field: Field) => ({
    id: `${uid}-${field}`,
    value: form[field],
    disabled: isSaving,
    'aria-invalid': !!errors[field],
    'aria-describedby': errors[field] ? `${uid}-${field}-error` : undefined,
    className: `${inputCls} ${errors[field] ? 'border-red-500 focus:border-red-500' : 'border-surface-border focus:border-brand-green'}`,
  });
  const row = (field: Field) => ({ id: `${uid}-${field}`, error: errors[field] });

  const select = (field: Field, options: string[]) => {
    // Un valor antiguo fuera del catálogo se conserva como opción
    const isSameList = field !== 'state' || form.country === saved.country;
    const all = saved[field] && isSameList && !options.includes(saved[field]) ? [saved[field], ...options] : options;
    return (
      <select {...control(field)} onChange={(e) => set({ [field]: e.target.value })}>
        <option value="">Selecciona</option>
        {all.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  };

  const amountInput = (field: 'income' | 'expenses') => (
    <input
      {...control(field)} type="number" min={0} step="0.01" inputMode="decimal" placeholder="0.00"
      onChange={(e) => set({ [field]: e.target.value.replace('-', '') })}
      onKeyDown={(e) => { if (['-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }}
    />
  );

  const stateOptions = stateOptionsFor(form.country);
  const bank = CLABE_BANK_CODES[form.clabe.slice(0, 3)];

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)} noValidate
      className="mb-8 bg-surface-card/60 backdrop-blur-md border border-white/5 rounded-2xl shadow-card p-5 sm:p-6"
    >
      <h2 className="text-lg font-bold text-white flex items-center gap-2">
        <UserRound size={20} className="text-brand-green-light" />
        Mis Datos Personales y Financieros
      </h2>
      <p className="text-sm text-text-secondary mt-1 mb-6">Se usan para prellenar tus solicitudes de préstamo.</p>

      <div className="space-y-8">
        <section>
          <h3 className={groupTitleCls}>Contacto y ubicación</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow {...row('phone')} label="Teléfono">
              <input
                {...control('phone')} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="8112345678"
                onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
              />
            </FieldRow>
            <FieldRow {...row('country')} label="País">
              <select {...control('country')} onChange={(e) => set({ country: e.target.value, state: '' })}>
                <option value="">Selecciona</option>
                {saved.country && !COUNTRIES.includes(saved.country) && <option value={saved.country}>{saved.country}</option>}
                {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FieldRow>
            <FieldRow {...row('state')} label={stateLabelFor(form.country)}>
              {stateOptions ? select('state', stateOptions) : (
                <input
                  {...control('state')} type="text" maxLength={60} disabled={isSaving || !form.country}
                  placeholder={form.country ? 'Ingresa tu estado o región' : 'Selecciona primero tu país'}
                  onChange={(e) => set({ state: e.target.value })}
                />
              )}
            </FieldRow>
          </div>
        </section>

        <section>
          <h3 className={groupTitleCls}>Personal y laboral</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow {...row('age')} label="Edad">
              <input
                {...control('age')} type="text" inputMode="numeric" placeholder="18"
                onChange={(e) => set({ age: e.target.value.replace(/\D/g, '').slice(0, 3) })}
              />
            </FieldRow>
            <FieldRow {...row('maritalStatus')} label="Estado civil">{select('maritalStatus', MARITAL_OPTIONS)}</FieldRow>
            <FieldRow {...row('employer')} label="Empresa donde trabajas" optional>
              <input
                {...control('employer')} type="text" maxLength={120} placeholder="Nombre de la empresa"
                onChange={(e) => set({ employer: e.target.value })}
              />
            </FieldRow>
            <FieldRow {...row('jobTitle')} label="Puesto / Ocupación">
              <input
                {...control('jobTitle')} type="text" maxLength={120} placeholder="Ej. Vendedor, estudiante"
                onChange={(e) => set({ jobTitle: e.target.value })}
              />
            </FieldRow>
            <FieldRow {...row('housingStatus')} label="Vivienda">{select('housingStatus', HOUSING_OPTIONS)}</FieldRow>
          </div>
        </section>

        <section>
          <h3 className={groupTitleCls}>Finanzas</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FieldRow {...row('income')} label="Ingresos mensuales (MXN)">{amountInput('income')}</FieldRow>
            <FieldRow {...row('expenses')} label="Gastos mensuales (MXN)">{amountInput('expenses')}</FieldRow>
            <FieldRow {...row('hasCreditCard')} label="¿Manejas tarjeta de crédito?">
              <select {...control('hasCreditCard')} onChange={(e) => set({ hasCreditCard: e.target.value })}>
                <option value="">Selecciona</option>
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
            </FieldRow>
            <FieldRow
              {...row('clabe')} label="CLABE interbancaria" optional
              hint={form.clabe.length === 18 && (
                <p className="text-xs text-brand-green-light mt-1 flex items-center gap-1">
                  <Check size={11} /> CLABE completa{bank && <> — <strong>{bank}</strong></>}
                </p>
              )}
            >
              <input
                {...control('clabe')} type="text" inputMode="numeric" autoComplete="off" placeholder="18 dígitos"
                onChange={(e) => set({ clabe: e.target.value.replace(/\D/g, '').slice(0, 18) })}
              />
            </FieldRow>
          </div>
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 mt-6 pt-5 border-t border-surface-border">
        {justSaved && !isDirty && (
          <span role="status" className="mr-auto inline-flex items-center gap-1.5 text-sm font-semibold text-brand-green-light">
            <CheckCircle2 size={16} /> Guardado
          </span>
        )}
        <button
          type="button" onClick={() => setForm(saved)} disabled={!isDirty || isSaving}
          className="px-4 py-2.5 rounded-xl border border-surface-border text-text-primary hover:text-white font-medium transition-colors disabled:opacity-40"
        >
          Descartar
        </button>
        <button
          type="submit" disabled={!canSave}
          className="inline-flex items-center gap-2 bg-brand-green hover:bg-brand-green-light text-white font-bold rounded-xl px-5 py-2.5 transition-all shadow-lg shadow-brand-green/20 disabled:opacity-40"
        >
          {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
          Guardar cambios
        </button>
      </div>
    </form>
  );
}
