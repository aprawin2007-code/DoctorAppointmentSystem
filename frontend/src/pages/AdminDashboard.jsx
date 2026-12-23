import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Stethoscope,
  Users,
  Calendar,
  Plus,
  Trash2,
  X,
  Loader2,
  Activity,
  Coins,
  Pencil,
  Save,
  CheckCircle2,
} from 'lucide-react';
import { adminApi, doctorApi, extractErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import StatusBadge from '../components/StatusBadge';
import AppointmentFilters, {
  filterAppointments,
  getDefaultFilterState,
} from '../components/AppointmentFilters';
import { formatDate, formatTime } from '../utils/formatters';

const CURRENCY_PRESETS = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'CUSTOM', name: 'Custom Currency', symbol: '' },
];

const INITIAL_FORM = {
  fullName: '',
  email: '',
  password: '',
  phone: '',
  specialization: '',
  experienceYears: '1',
  consultationFee: '100',
  clinicAddress: '',
  bio: '',
};

export default function AdminDashboard() {
  const { showToast } = useToast();
  const { settings, applySettings, formatMoney } = useSettings();

  const [stats, setStats] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('doctors');

  // Add / Edit Doctor Modal
  const [showModal, setShowModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [apptFilter, setApptFilter] = useState(() => getDefaultFilterState());

  // Currency Settings Form
  const [preset, setPreset] = useState('USD');
  const [currencyForm, setCurrencyForm] = useState({
    currencyCode: settings.currencyCode,
    currencyName: settings.currencyName,
    currencySymbol: settings.currencySymbol,
    exchangeRate: String(settings.exchangeRate),
  });
  const [savingCurrency, setSavingCurrency] = useState(false);

  useEffect(() => {
    setCurrencyForm({
      currencyCode: settings.currencyCode,
      currencyName: settings.currencyName,
      currencySymbol: settings.currencySymbol,
      exchangeRate: String(settings.exchangeRate),
    });
    const matched = CURRENCY_PRESETS.find((p) => p.code === settings.currencyCode);
    setPreset(matched ? matched.code : 'CUSTOM');
  }, [settings]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, docsData, apptsData] = await Promise.all([
        adminApi.getStats(),
        doctorApi.getAll(),
        adminApi.getAppointments(),
      ]);
      setStats(statsData);
      setDoctors(docsData);
      setAppointments(apptsData);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load admin overview.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePresetChange = (code) => {
    setPreset(code);
    if (code === 'CUSTOM') return;
    const found = CURRENCY_PRESETS.find((p) => p.code === code);
    if (found) {
      setCurrencyForm((prev) => ({
        ...prev,
        currencyCode: found.code,
        currencyName: found.name,
        currencySymbol: found.symbol,
      }));
    }
  };

  const handleSaveCurrency = async (e) => {
    e.preventDefault();
    const rate = Number(currencyForm.exchangeRate);
    if (!rate || rate <= 0) {
      showToast('Conversion rate / value must be greater than 0.', 'error');
      return;
    }
    setSavingCurrency(true);
    try {
      const updated = await adminApi.updateSettings({
        currencyCode: currencyForm.currencyCode.trim().toUpperCase(),
        currencyName: currencyForm.currencyName.trim(),
        currencySymbol: currencyForm.currencySymbol.trim(),
        exchangeRate: rate,
      });
      applySettings(updated);
      showToast(
        `Currency updated to ${updated.currencyName} (${updated.currencySymbol}) across all modules!`,
        'success'
      );
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update currency settings.'), 'error');
    } finally {
      setSavingCurrency(false);
    }
  };

  const openAddModal = () => {
    setEditingDoctor(null);
    setForm(INITIAL_FORM);
    setShowModal(true);
  };

  const openEditModal = (doc) => {
    setEditingDoctor(doc);
    setForm({
      fullName: doc.fullName || '',
      email: doc.email || '',
      password: '',
      phone: doc.phone || '',
      specialization: doc.specialization || '',
      experienceYears: String(doc.experienceYears ?? 0),
      consultationFee: String(doc.consultationFee ?? 0),
      clinicAddress: doc.clinicAddress || '',
      bio: doc.bio || '',
    });
    setShowModal(true);
  };

  const handleSaveDoctor = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDoctor) {
        await doctorApi.update(editingDoctor.id, {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          specialization: form.specialization,
          experienceYears: Number(form.experienceYears),
          consultationFee: Number(form.consultationFee),
          clinicAddress: form.clinicAddress,
          bio: form.bio,
        });
        showToast(`${form.fullName} updated!`, 'success');
      } else {
        await adminApi.createDoctor({
          ...form,
          experienceYears: Number(form.experienceYears),
          consultationFee: Number(form.consultationFee),
        });
        showToast('Doctor added with default Mon–Fri schedule!', 'success');
      }
      setShowModal(false);
      setEditingDoctor(null);
      setForm(INITIAL_FORM);
      loadData();
    } catch (err) {
      showToast(
        extractErrorMessage(err, editingDoctor ? 'Failed to update doctor.' : 'Failed to create doctor.'),
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDoctor = async (id, name) => {
    if (!window.confirm(`Remove ${name} and their associated schedule & appointments?`)) return;
    setDeletingId(id);
    try {
      await adminApi.deleteDoctor(id);
      showToast(`${name} removed.`, 'info');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to remove doctor.'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredAppointments = useMemo(
    () => filterAppointments(appointments, apptFilter),
    [appointments, apptFilter]
  );

  const filteredTotalFee = useMemo(
    () =>
      filteredAppointments.reduce((sum, a) => {
        if (a.status === 'CANCELLED') return sum;
        return sum + (Number(a.consultationFee) || 0);
      }, 0),
    [filteredAppointments]
  );

  const previewSettings = {
    currencyCode: currencyForm.currencyCode || 'USD',
    currencyName: currencyForm.currencyName || 'US Dollar',
    currencySymbol: currencyForm.currencySymbol || '$',
    exchangeRate: Number(currencyForm.exchangeRate) > 0 ? Number(currencyForm.exchangeRate) : 1,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
            Admin Console
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            System Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Active currency:{' '}
            <span className="font-semibold text-teal-700">
              {settings.currencyName} ({settings.currencySymbol} {settings.currencyCode})
            </span>{' '}
            • Rate: <span className="font-semibold">{settings.exchangeRate}x</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button onClick={() => setTab('currency')} className="btn-secondary">
            <Coins className="w-4 h-4 text-teal-700" />
            Currency Settings
          </button>
          <button onClick={openAddModal} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Doctor
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Doctors
            </p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1.5">
              {stats?.totalDoctors ?? '—'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center">
            <Stethoscope className="w-6 h-6" />
          </div>
        </div>

        <div className="card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Patients
            </p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1.5">
              {stats?.totalPatients ?? '—'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Appointments
            </p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1.5">
              {stats?.totalAppointments ?? '—'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        <div className="card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pending Requests
            </p>
            <p className="text-3xl font-extrabold text-amber-600 mt-1.5">
              {stats?.pendingAppointments ?? '—'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Management Card */}
      <div className="card-surface overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">Management</h2>
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 gap-1">
            <button
              onClick={() => setTab('doctors')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'doctors'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Doctors ({doctors.length})
            </button>
            <button
              onClick={() => setTab('appointments')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'appointments'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              All Appointments ({appointments.length})
            </button>
            <button
              onClick={() => setTab('currency')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                tab === 'currency'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              Currency & Money
            </button>
          </div>
        </div>

        {tab === 'currency' ? (
          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-5 gap-8">
            <form onSubmit={handleSaveCurrency} className="lg:col-span-3 space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">Global Currency Settings</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Select the currency name (Dollar, Rupee, Euro, etc.) and conversion multiplier.
                  Changes apply immediately across the Home Page, Doctor Details, Patient Dashboard,
                  Doctor Dashboard, and Admin Console.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Currency Preset
                </label>
                <select
                  value={preset}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="input-field"
                >
                  {CURRENCY_PRESETS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code === 'CUSTOM'
                        ? 'Custom Currency'
                        : `${p.name} (${p.symbol} — ${p.code})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Currency Name
                  </label>
                  <input
                    type="text"
                    required
                    value={currencyForm.currencyName}
                    onChange={(e) =>
                      setCurrencyForm({ ...currencyForm, currencyName: e.target.value })
                    }
                    placeholder="e.g. Indian Rupee"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Currency Code
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={currencyForm.currencyCode}
                    onChange={(e) =>
                      setCurrencyForm({
                        ...currencyForm,
                        currencyCode: e.target.value.toUpperCase(),
                      })
                    }
                    placeholder="e.g. INR"
                    className="input-field uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Symbol
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={currencyForm.currencySymbol}
                    onChange={(e) =>
                      setCurrencyForm({ ...currencyForm, currencySymbol: e.target.value })
                    }
                    placeholder="e.g. ₹ or $"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Money Value / Conversion Rate (Multiplier)
                </label>
                <input
                  type="number"
                  required
                  min="0.0001"
                  step="any"
                  value={currencyForm.exchangeRate}
                  onChange={(e) =>
                    setCurrencyForm({ ...currencyForm, exchangeRate: e.target.value })
                  }
                  placeholder="1"
                  className="input-field"
                />
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Use <span className="font-semibold">1</span> to display stored fee numbers
                  directly with the new symbol (e.g., 100 →{' '}
                  {formatMoney(100, { ...previewSettings, exchangeRate: 1 })}), or enter a rate like{' '}
                  <span className="font-semibold">84</span> to convert base amounts automatically
                  across every module.
                </p>
              </div>

              <div className="pt-2">
                <button type="submit" disabled={savingCurrency} className="btn-primary px-6 py-2.5">
                  {savingCurrency ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Save & Apply to All Modules
                </button>
              </div>
            </form>

            {/* Live Preview Card */}
            <div className="lg:col-span-2">
              <div className="rounded-2xl bg-gradient-to-br from-teal-50 to-sky-50 p-6 ring-1 ring-teal-200/70 space-y-4">
                <div className="flex items-center gap-2 text-teal-800">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-wider">Live Preview</span>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Selected Money</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">
                    {previewSettings.currencyName} ({previewSettings.currencyCode})
                  </p>
                </div>
                <div className="space-y-2.5 pt-3 border-t border-teal-200/60">
                  {[100, 150, 250].map((sample) => (
                    <div
                      key={sample}
                      className="flex items-center justify-between text-sm bg-white/80 rounded-xl px-4 py-2.5 ring-1 ring-slate-200/60"
                    >
                      <span className="text-slate-500">Base fee {sample}</span>
                      <span className="font-extrabold text-teal-700">
                        {formatMoney(sample, previewSettings)}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  All doctor cards, booking details, patient tables, and admin views update
                  instantly once saved and stay persisted in MySQL.
                </p>
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="p-8 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 rounded-xl skeleton" />
            ))}
          </div>
        ) : tab === 'doctors' ? (
          doctors.length === 0 ? (
            <div className="p-12 text-center">
              <Stethoscope className="w-10 h-10 text-teal-600/70 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">No doctors added yet</h3>
              <p className="text-sm text-slate-500 mt-1 mb-5">
                Add your first doctor profile to start accepting appointments.
              </p>
              <button onClick={openAddModal} className="btn-primary">
                <Plus className="w-4 h-4" />
                Add Doctor
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Doctor
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Specialization
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Experience
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Fee ({settings.currencyCode})
                    </th>
                    <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {doctors.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-slate-900">{doc.fullName}</p>
                        <p className="text-xs text-slate-500">{doc.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold">
                          {doc.specialization}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {doc.experienceYears} yrs
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-slate-900">
                          {formatMoney(doc.consultationFee)}
                        </p>
                        {settings.exchangeRate !== 1 && (
                          <p className="text-[11px] text-slate-400">
                            Base: {doc.consultationFee}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEditModal(doc)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 ring-1 ring-teal-200 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteDoctor(doc.id, doc.fullName)}
                            disabled={deletingId === doc.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 ring-1 ring-rose-200 transition-colors disabled:opacity-60"
                          >
                            {deletingId === doc.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : appointments.length === 0 ? (
          <div className="p-12 text-center">
            <Calendar className="w-10 h-10 text-teal-600/70 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">No appointments yet</h3>
            <p className="text-sm text-slate-500 mt-1">
              Bookings made by patients will appear here.
            </p>
          </div>
        ) : (
          <>
            <AppointmentFilters
              appointments={appointments}
              filter={apptFilter}
              onChange={setApptFilter}
              totalFiltered={filteredAppointments.length}
              summaryLabel={`Total Fee: ${formatMoney(filteredTotalFee)}`}
            />
            {filteredAppointments.length === 0 ? (
              <div className="p-12 text-center">
                <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900">
                  No matching appointments
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Try changing the date range, month, year, or status filter.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Patient
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Doctor
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Date & Time
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Fee ({settings.currencyCode})
                      </th>
                      <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAppointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4">
                          <p className="text-sm font-semibold text-slate-900">{appt.patientName}</p>
                          <p className="text-xs text-slate-500">{appt.patientEmail}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-semibold text-slate-900">{appt.doctorName}</p>
                          <p className="text-xs text-slate-500">{appt.doctorSpecialization}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-700">
                          <p className="font-semibold">{formatDate(appt.appointmentDate)}</p>
                          <p className="text-teal-700">{formatTime(appt.startTime)}</p>
                        </td>
                        <td className="px-6 py-4 text-sm font-semibold text-slate-900">
                          {formatMoney(appt.consultationFee)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <StatusBadge status={appt.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Doctor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="card-surface w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-fade-scale">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingDoctor ? 'Edit Doctor & Fee' : 'Add New Doctor'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingDoctor
                    ? 'Update profile details or consultation fee.'
                    : 'A default Mon–Fri (9 AM – 1 PM) schedule will be created automatically.'}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDoctor} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Dr. Full Name"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="Phone number"
                    className="input-field"
                  />
                </div>
              </div>

              <div className={`grid grid-cols-1 ${editingDoctor ? '' : 'sm:grid-cols-2'} gap-4`}>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingDoctor)}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="doctor@example.com"
                    className="input-field disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
                {!editingDoctor && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Temporary Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      placeholder="At least 6 characters"
                      className="input-field"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    required
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    placeholder="e.g. Cardiology"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Experience (yrs)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.experienceYears}
                    onChange={(e) => setForm({ ...form, experienceYears: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Base Fee ({settings.currencySymbol} {settings.currencyCode})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.consultationFee}
                    onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinic Address
                </label>
                <input
                  type="text"
                  value={form.clinicAddress}
                  onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })}
                  placeholder="Clinic street address"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  placeholder="Brief clinical background and specialties..."
                  className="input-field resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingDoctor ? 'Save Changes' : 'Create Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
