import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, Plus, XCircle, Stethoscope, Loader2 } from 'lucide-react';
import { appointmentApi, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import AppointmentFilters, {
  filterAppointments,
  getDefaultFilterState,
} from '../components/AppointmentFilters';
import { useSettings } from '../context/SettingsContext';
import { formatDate, formatTime, getTodayIso } from '../utils/formatters';

export default function PatientDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { formatMoney } = useSettings();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [apptFilter, setApptFilter] = useState(() => getDefaultFilterState());
  const [cancellingId, setCancellingId] = useState(null);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await appointmentApi.getPatientAppointments();
      setAppointments(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load appointments.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleCancel = async (id) => {
    setCancellingId(id);
    try {
      const updated = await appointmentApi.updateStatus(id, 'CANCELLED');
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      showToast('Appointment cancelled.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Unable to cancel appointment.'), 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const todayIso = getTodayIso();

  const { upcoming, past } = useMemo(() => {
    const up = [];
    const pa = [];
    for (const appt of appointments) {
      const isPastDate = appt.appointmentDate < todayIso;
      if (isPastDate || appt.status === 'COMPLETED' || appt.status === 'CANCELLED') {
        pa.push(appt);
      } else {
        up.push(appt);
      }
    }
    return { upcoming: up, past: pa };
  }, [appointments, todayIso]);

  const tabAppointments = tab === 'upcoming' ? upcoming : tab === 'past' ? past : appointments;
  const displayed = useMemo(
    () => filterAppointments(tabAppointments, apptFilter),
    [tabAppointments, apptFilter]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
            Patient Portal
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Hello, {user?.fullName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Track upcoming consultations and view your past medical visits.
          </p>
        </div>
        <Link to="/" className="btn-primary shrink-0">
          <Plus className="w-4 h-4" />
          Book Appointment
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Bookings
          </p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{appointments.length}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Upcoming Visits
          </p>
          <p className="text-3xl font-extrabold text-teal-700 mt-2">{upcoming.length}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Completed / Past
          </p>
          <p className="text-3xl font-extrabold text-sky-600 mt-2">{past.length}</p>
        </div>
      </div>

      {/* Appointments Table Card */}
      <div className="card-surface overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">My Appointments</h2>
          <div className="inline-flex p-1 rounded-xl bg-slate-100">
            <button
              onClick={() => setTab('upcoming')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'upcoming'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Upcoming ({upcoming.length})
            </button>
            <button
              onClick={() => setTab('past')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'past'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Past ({past.length})
            </button>
            <button
              onClick={() => setTab('all')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                tab === 'all'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              All ({appointments.length})
            </button>
          </div>
        </div>

        {!loading && tabAppointments.length > 0 && (
          <AppointmentFilters
            appointments={tabAppointments}
            filter={apptFilter}
            onChange={setApptFilter}
            totalFiltered={displayed.length}
          />
        )}

        {loading ? (
          <div className="p-10 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 rounded-xl skeleton" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-3">
              <Calendar className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">
              No {tab} appointments
            </h3>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              {tab === 'upcoming'
                ? 'Ready to schedule a visit? Browse our available specialists.'
                : 'Completed or cancelled appointments will appear here.'}
            </p>
            {tab === 'upcoming' && (
              <Link to="/" className="btn-primary">
                <Stethoscope className="w-4 h-4" />
                Find a Doctor
              </Link>
            )}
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
                    Date & Time
                  </th>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Symptoms
                  </th>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Fee
                  </th>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Status
                  </th>
                  <th className="px-6 py-3.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayed.map((appt) => {
                  const canCancel = appt.status === 'PENDING' || appt.status === 'CONFIRMED';
                  return (
                    <tr key={appt.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <Link
                          to={`/doctors/${appt.doctorId}`}
                          className="font-semibold text-sm text-slate-900 hover:text-teal-700"
                        >
                          {appt.doctorName}
                        </Link>
                        <p className="text-xs text-slate-500">{appt.doctorSpecialization}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-teal-600" />
                          {formatDate(appt.appointmentDate)}
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                          <Clock className="w-3.5 h-3.5 text-sky-500" />
                          {formatTime(appt.startTime)}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-xs text-slate-600 max-w-xs line-clamp-2">
                          {appt.symptoms || '—'}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-slate-900">
                        {formatMoney(appt.consultationFee)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        {canCancel ? (
                          <button
                            onClick={() => handleCancel(appt.id)}
                            disabled={cancellingId === appt.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 ring-1 ring-rose-200/80 transition-colors disabled:opacity-60"
                          >
                            {cancellingId === appt.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            Cancel
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
