import React, { useMemo } from 'react';
import { Calendar, Clock, Filter, RotateCcw } from 'lucide-react';

const FILTER_MODES = [
  { id: 'all', label: 'All' },
  { id: 'recent', label: 'Recent' },
  { id: 'month', label: 'Month-wise' },
  { id: 'year', label: 'Yearly' },
  { id: 'custom', label: 'Custom Date' },
];

export function getDefaultFilterState() {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  return {
    mode: 'all',
    month: `${yyyy}-${mm}`,
    year: yyyy,
    fromDate: '',
    toDate: '',
    status: 'ALL',
  };
}

export function filterAppointments(appointments, filter) {
  if (!Array.isArray(appointments)) return [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const msPerDay = 1000 * 60 * 60 * 24;

  const filtered = appointments.filter((appt) => {
    // Status filter
    if (filter.status && filter.status !== 'ALL' && appt.status !== filter.status) {
      return false;
    }

    const apptDateStr = appt.appointmentDate || '';
    if (!apptDateStr) return filter.mode === 'all';

    if (filter.mode === 'all') {
      return true;
    }

    if (filter.mode === 'recent') {
      const [y, m, d] = apptDateStr.split('-').map(Number);
      const apptDate = new Date(y, m - 1, d);
      const daysDiffFromToday = Math.abs((apptDate - today) / msPerDay);

      let recentlyBooked = false;
      if (appt.createdAt) {
        const created = new Date(appt.createdAt);
        if (!Number.isNaN(created.getTime())) {
          recentlyBooked = Math.abs((today - created) / msPerDay) <= 30;
        }
      }
      return daysDiffFromToday <= 30 || recentlyBooked;
    }

    if (filter.mode === 'month') {
      if (!filter.month) return true;
      return apptDateStr.startsWith(filter.month);
    }

    if (filter.mode === 'year') {
      if (!filter.year) return true;
      return apptDateStr.startsWith(`${filter.year}-`);
    }

    if (filter.mode === 'custom') {
      if (filter.fromDate && apptDateStr < filter.fromDate) return false;
      if (filter.toDate && apptDateStr > filter.toDate) return false;
      return true;
    }

    return true;
  });

  // Sort newest date & time first
  return [...filtered].sort((a, b) => {
    const aKey = `${a.appointmentDate || ''}T${a.startTime || '00:00'}`;
    const bKey = `${b.appointmentDate || ''}T${b.startTime || '00:00'}`;
    return bKey.localeCompare(aKey);
  });
}

export default function AppointmentFilters({
  appointments,
  filter,
  onChange,
  totalFiltered,
  summaryLabel,
}) {
  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    for (const appt of appointments || []) {
      if (appt.appointmentDate && appt.appointmentDate.length >= 4) {
        set.add(appt.appointmentDate.slice(0, 4));
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [appointments]);

  const isDefault =
    filter.mode === 'all' &&
    filter.status === 'ALL' &&
    !filter.fromDate &&
    !filter.toDate;

  const isInvalidRange =
    filter.mode === 'custom' &&
    filter.fromDate &&
    filter.toDate &&
    filter.fromDate > filter.toDate;

  const update = (patch) => onChange({ ...filter, ...patch });

  return (
    <div className="px-5 py-4 bg-slate-50/70 border-b border-slate-100 space-y-3">
      {/* Row 1: Mode Pills + Count */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            <Filter className="w-3.5 h-3.5 text-teal-600" />
            Filter:
          </span>
          {FILTER_MODES.map((m) => {
            const active = filter.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ mode: m.id })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-teal-300 hover:text-teal-700'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-slate-500">
            Showing <span className="font-bold text-slate-900">{totalFiltered}</span> of{' '}
            <span className="font-semibold text-slate-700">{appointments.length}</span>
          </span>
          {summaryLabel && (
            <span className="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 font-bold ring-1 ring-teal-200/70">
              {summaryLabel}
            </span>
          )}
        </div>
      </div>

      {/* Row 2: Contextual Controls + Status + Reset */}
      <div className="flex flex-wrap items-end gap-3">
        {filter.mode === 'recent' && (
          <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white ring-1 ring-slate-200 text-xs text-slate-600">
            <Clock className="w-3.5 h-3.5 text-sky-500" />
            Appointments booked or scheduled within the last 30 days
          </div>
        )}

        {filter.mode === 'month' && (
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-teal-600" />
              Select Month
            </label>
            <input
              type="month"
              value={filter.month}
              onChange={(e) => update({ month: e.target.value })}
              className="input-field py-1.5 px-3 text-xs w-44"
            />
          </div>
        )}

        {filter.mode === 'year' && (
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-teal-600" />
              Select Year
            </label>
            <select
              value={filter.year}
              onChange={(e) => update({ year: e.target.value })}
              className="input-field py-1.5 px-3 text-xs w-32"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        )}

        {filter.mode === 'custom' && (
          <>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-500">From Date</label>
              <input
                type="date"
                value={filter.fromDate}
                max={filter.toDate || undefined}
                onChange={(e) => update({ fromDate: e.target.value })}
                className="input-field py-1.5 px-3 text-xs w-40"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-slate-500">To Date</label>
              <input
                type="date"
                value={filter.toDate}
                min={filter.fromDate || undefined}
                onChange={(e) => update({ toDate: e.target.value })}
                className="input-field py-1.5 px-3 text-xs w-40"
              />
            </div>
          </>
        )}

        {/* Status Filter */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-semibold text-slate-500">Status</label>
          <select
            value={filter.status}
            onChange={(e) => update({ status: e.target.value })}
            className="input-field py-1.5 px-3 text-xs w-36"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>

        {!isDefault && (
          <button
            type="button"
            onClick={() => onChange(getDefaultFilterState())}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-slate-600 text-xs font-semibold ring-1 ring-slate-200 hover:text-rose-600 hover:ring-rose-200 hover:bg-rose-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {isInvalidRange && (
        <p className="text-xs font-medium text-rose-600">
          "From Date" cannot be after "To Date". Please pick a valid date range.
        </p>
      )}
    </div>
  );
}
