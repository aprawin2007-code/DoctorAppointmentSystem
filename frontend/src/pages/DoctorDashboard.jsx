import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  BadgeCheck,
  XCircle,
  Plus,
  Trash2,
  Loader2,
  Users,
} from 'lucide-react';
import { doctorApi, appointmentApi, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import AppointmentFilters, {
  filterAppointments,
  getDefaultFilterState,
} from '../components/AppointmentFilters';
import { useSettings } from '../context/SettingsContext';
import { formatDate, formatDayLabel, formatTime } from '../utils/formatters';

const DAYS_OF_WEEK = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
];

export default function DoctorDashboard() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { formatMoney, settings } = useSettings();

  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [apptFilter, setApptFilter] = useState(() => getDefaultFilterState());

  const [avForm, setAvForm] = useState({
    dayOfWeek: 'MONDAY',
    startTime: '09:00',
    endTime: '13:00',
    slotDurationMinutes: '30',
  });
  const [addingAv, setAddingAv] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [me, appts] = await Promise.all([
        doctorApi.getMe(),
        appointmentApi.getDoctorAppointments(),
      ]);
      setProfile(me);
      setAppointments(appts);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load doctor dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusUpdate = async (id, status) => {
    setUpdatingId(id);
    try {
      const updated = await appointmentApi.updateStatus(id, status);
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
      showToast(`Appointment marked as ${status}.`, 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to update status.'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddAvailability = async (e) => {
    e.preventDefault();
    if (!profile) return;
    setAddingAv(true);
    try {
      const created = await doctorApi.addAvailability(profile.id, {
        dayOfWeek: avForm.dayOfWeek,
        startTime: avForm.startTime,
        endTime: avForm.endTime,
        slotDurationMinutes: Number(avForm.slotDurationMinutes),
      });
      setProfile((prev) => ({
        ...prev,
        availabilities: [...(prev.availabilities || []), created],
      }));
      showToast('Availability slot added!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not add availability.'), 'error');
    } finally {
      setAddingAv(false);
    }
  };

  const handleDeleteAvailability = async (availabilityId) => {
    if (!profile) return;
    try {
      await doctorApi.deleteAvailability(profile.id, availabilityId);
      setProfile((prev) => ({
        ...prev,
        availabilities: prev.availabilities.filter((a) => a.id !== availabilityId),
      }));
      showToast('Availability removed.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not delete availability.'), 'error');
    }
  };

  const filteredAppointments = useMemo(
    () => filterAppointments(appointments, apptFilter),
    [appointments, apptFilter]
  );

  const pendingCount = appointments.filter((a) => a.status === 'PENDING').length;
  const confirmedCount = appointments.filter((a) => a.status === 'CONFIRMED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
          Doctor Portal
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {profile?.fullName || user?.fullName}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {profile?.specialization ? `${profile.specialization} • ` : ''}
          {profile?.consultationFee !== undefined
            ? `Fee: ${formatMoney(profile.consultationFee)} (${settings.currencyCode}) • `
            : ''}
          Manage your weekly availability and patient appointments.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Appointments
          </p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{appointments.length}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
            Pending Review
          </p>
          <p className="text-3xl font-extrabold text-amber-600 mt-2">{pendingCount}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Confirmed
          </p>
          <p className="text-3xl font-extrabold text-sky-600 mt-2">{confirmedCount}</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Completed
          </p>
          <p className="text-3xl font-extrabold text-emerald-600 mt-2">{completedCount}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Appointments Table */}
        <div className="lg:col-span-2 card-surface overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-700" />
              Patient Appointments
            </h2>
          </div>

          {loading ? (
            <div className="p-8 space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-14 rounded-xl skeleton" />
              ))}
            </div>
          ) : appointments.length === 0 ? (
            <div className="p-12 text-center">
              <Calendar className="w-10 h-10 text-teal-600/70 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900">No appointments yet</h3>
              <p className="text-sm text-slate-500 mt-1">
                Ensure your weekly availability is set so patients can book slots with you.
              </p>
            </div>
          ) : (
            <>
              <AppointmentFilters
                appointments={appointments}
                filter={apptFilter}
                onChange={setApptFilter}
                totalFiltered={filteredAppointments.length}
              />
              {filteredAppointments.length === 0 ? (
                <div className="p-12 text-center">
                  <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-slate-900">
                    No matching appointments
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Try adjusting the date range, month, year, or status filter.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Patient
                        </th>
                        <th className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Schedule
                        </th>
                        <th className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Status
                        </th>
                        <th className="px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAppointments.map((appt) => {
                        const busy = updatingId === appt.id;
                        return (
                          <tr key={appt.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-5 py-4">
                              <p className="text-sm font-semibold text-slate-900">{appt.patientName}</p>
                              <p className="text-xs text-slate-500">{appt.patientEmail}</p>
                              {appt.symptoms && (
                                <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                                  Note: {appt.symptoms}
                                </p>
                              )}
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <p className="text-xs font-semibold text-slate-800">
                                {formatDate(appt.appointmentDate)}
                              </p>
                              <p className="text-xs text-teal-700 font-medium mt-0.5">
                                {formatTime(appt.startTime)}
                              </p>
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap">
                              <StatusBadge status={appt.status} />
                            </td>
                            <td className="px-5 py-4 whitespace-nowrap text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {appt.status === 'PENDING' && (
                                  <button
                                    onClick={() => handleStatusUpdate(appt.id, 'CONFIRMED')}
                                    disabled={busy}
                                    title="Confirm Appointment"
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 text-sky-700 hover:bg-sky-100 ring-1 ring-sky-200 transition-colors disabled:opacity-60"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Confirm
                                  </button>
                                )}
                                {(appt.status === 'PENDING' || appt.status === 'CONFIRMED') && (
                                  <>
                                    <button
                                      onClick={() => handleStatusUpdate(appt.id, 'COMPLETED')}
                                      disabled={busy}
                                      title="Mark Completed"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 ring-1 ring-emerald-200 transition-colors disabled:opacity-60"
                                    >
                                      <BadgeCheck className="w-3.5 h-3.5" />
                                      Complete
                                    </button>
                                    <button
                                      onClick={() => handleStatusUpdate(appt.id, 'CANCELLED')}
                                      disabled={busy}
                                      title="Cancel Appointment"
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 ring-1 ring-rose-200 transition-colors disabled:opacity-60"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                                {(appt.status === 'COMPLETED' || appt.status === 'CANCELLED') && (
                                  <span className="text-xs text-slate-400">Closed</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

        {/* Weekly Availability Manager */}
        <div className="space-y-5">
          <div className="card-surface p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-teal-700" />
              Add Weekly Slot
            </h2>
            <form onSubmit={handleAddAvailability} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Day of Week
                </label>
                <select
                  value={avForm.dayOfWeek}
                  onChange={(e) => setAvForm({ ...avForm, dayOfWeek: e.target.value })}
                  className="input-field"
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {formatDayLabel(d)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Start</label>
                  <input
                    type="time"
                    required
                    value={avForm.startTime}
                    onChange={(e) => setAvForm({ ...avForm, startTime: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">End</label>
                  <input
                    type="time"
                    required
                    value={avForm.endTime}
                    onChange={(e) => setAvForm({ ...avForm, endTime: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Slot Duration (minutes)
                </label>
                <select
                  value={avForm.slotDurationMinutes}
                  onChange={(e) =>
                    setAvForm({ ...avForm, slotDurationMinutes: e.target.value })
                  }
                  className="input-field"
                >
                  <option value="15">15 minutes</option>
                  <option value="20">20 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </div>
              <button type="submit" disabled={addingAv} className="btn-primary w-full py-2.5">
                {addingAv ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Add Availability
              </button>
            </form>
          </div>

          <div className="card-surface p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3">
              Current Schedule ({profile?.availabilities?.length || 0})
            </h3>
            {profile?.availabilities?.length > 0 ? (
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {profile.availabilities.map((av) => (
                  <div
                    key={av.id}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 ring-1 ring-slate-200/70"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {formatDayLabel(av.dayOfWeek)}
                      </p>
                      <p className="text-[11px] text-teal-700 font-medium">
                        {formatTime(av.startTime)} – {formatTime(av.endTime)} ({av.slotDurationMinutes}m)
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteAvailability(av.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      title="Remove slot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No availability windows added yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
