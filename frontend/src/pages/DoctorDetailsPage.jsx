import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Mail,
  Phone,
  Stethoscope,
  CheckCircle2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { doctorApi, appointmentApi, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSettings } from '../context/SettingsContext';
import {
  formatDate,
  formatDayLabel,
  formatTime,
  getInitials,
  getSpecializationStyle,
  getTodayIso,
} from '../utils/formatters';

export default function DoctorDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { showToast } = useToast();
  const { formatMoney } = useSettings();

  const [doctor, setDoctor] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [doctorError, setDoctorError] = useState('');

  const [selectedDate, setSelectedDate] = useState(() => getTodayIso());
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [symptoms, setSymptoms] = useState('');
  const [booking, setBooking] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    let active = true;
    const loadDoctor = async () => {
      setLoadingDoctor(true);
      setDoctorError('');
      try {
        const data = await doctorApi.getById(id);
        if (active) setDoctor(data);
      } catch (err) {
        if (active) setDoctorError(extractErrorMessage(err, 'Doctor not found.'));
      } finally {
        if (active) setLoadingDoctor(false);
      }
    };
    loadDoctor();
    return () => {
      active = false;
    };
  }, [id]);

  const loadSlots = useCallback(async () => {
    if (!id || !selectedDate) return;
    setLoadingSlots(true);
    setSelectedSlot(null);
    try {
      const data = await doctorApi.getSlots(id, selectedDate);
      setSlots(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load available slots.'), 'error');
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [id, selectedDate, showToast]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please sign in as a patient to book an appointment.', 'info');
      navigate('/login', { state: { from: { pathname: `/doctors/${id}` } } });
      return;
    }
    if (user.role !== 'PATIENT') {
      showToast('Only patient accounts can book appointments.', 'error');
      return;
    }
    if (!selectedSlot) {
      showToast('Please select a time slot first.', 'error');
      return;
    }

    setBooking(true);
    try {
      const created = await appointmentApi.book({
        doctorId: Number(id),
        appointmentDate: selectedDate,
        startTime: selectedSlot.startTime,
        symptoms: symptoms.trim(),
      });
      setConfirmation(created);
      setSymptoms('');
      showToast('Appointment booked successfully!', 'success');
      loadSlots();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to book appointment.'), 'error');
      loadSlots();
    } finally {
      setBooking(false);
    }
  };

  if (loadingDoctor) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-5 w-32 skeleton rounded mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 card-surface p-8 space-y-5">
            <div className="flex gap-5">
              <div className="w-20 h-20 rounded-2xl skeleton" />
              <div className="space-y-3 flex-1">
                <div className="h-5 w-28 rounded-full skeleton" />
                <div className="h-8 w-64 rounded skeleton" />
                <div className="h-4 w-48 rounded skeleton" />
              </div>
            </div>
            <div className="h-24 w-full rounded skeleton" />
          </div>
          <div className="card-surface p-8 space-y-4">
            <div className="h-6 w-40 rounded skeleton" />
            <div className="h-11 w-full rounded-xl skeleton" />
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-10 rounded-xl skeleton" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (doctorError || !doctor) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <div className="card-surface p-10">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Doctor not found</h2>
          <p className="text-sm text-slate-500 mb-6">{doctorError}</p>
          <Link to="/" className="btn-primary">
            <ArrowLeft className="w-4 h-4" />
            Back to Doctors
          </Link>
        </div>
      </div>
    );
  }

  const gradient = getSpecializationStyle(doctor.specialization);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-teal-700 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to specialists
      </Link>

      {/* Booking Confirmation Banner */}
      {confirmation && (
        <div className="mb-8 card-surface p-6 bg-emerald-50/70 ring-emerald-200 animate-fade-scale">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Appointment Confirmed!</h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  Your visit with <span className="font-semibold">{confirmation.doctorName}</span>{' '}
                  is booked for{' '}
                  <span className="font-semibold">
                    {formatDate(confirmation.appointmentDate)} at{' '}
                    {formatTime(confirmation.startTime)}
                  </span>
                  . Status: <span className="font-semibold text-amber-700">PENDING</span>
                </p>
              </div>
            </div>
            <Link to="/patient/dashboard" className="btn-primary shrink-0">
              View My Appointments
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Left: Doctor Profile */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card-surface p-6 sm:p-8 animate-fade-up">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <div
                className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${gradient} text-white font-bold text-2xl flex items-center justify-center shrink-0 shadow-sm`}
              >
                {getInitials(doctor.fullName)}
              </div>
              <div className="flex-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-2">
                  <Stethoscope className="w-3.5 h-3.5" />
                  {doctor.specialization}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {doctor.fullName}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-teal-600" />
                    {doctor.experienceYears} years experience
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    Consultation Fee: {formatMoney(doctor.consultationFee)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2">
                About
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                {doctor.bio || 'Board-certified specialist dedicated to patient-centered care.'}
              </p>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              {doctor.clinicAddress && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50">
                  <MapPin className="w-4 h-4 text-sky-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                      Clinic Location
                    </p>
                    <p className="text-slate-700 font-medium mt-0.5">{doctor.clinicAddress}</p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50">
                <Mail className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Contact
                  </p>
                  <p className="text-slate-700 font-medium mt-0.5 truncate">{doctor.email}</p>
                  {doctor.phone && (
                    <p className="text-slate-500 text-xs mt-0.5 inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {doctor.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Weekly Schedule Card */}
          <div className="card-surface p-6 sm:p-8 animate-fade-up">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-teal-700" />
              Weekly Consultation Hours
            </h2>
            {doctor.availabilities && doctor.availabilities.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {doctor.availabilities.map((av) => (
                  <div
                    key={av.id}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 ring-1 ring-slate-200/70"
                  >
                    <span className="text-sm font-semibold text-slate-800">
                      {formatDayLabel(av.dayOfWeek)}
                    </span>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-teal-700">
                        {formatTime(av.startTime)} – {formatTime(av.endTime)}
                      </p>
                      <p className="text-[11px] text-slate-400">{av.slotDurationMinutes} min slots</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                No weekly schedule published yet. Please check back soon.
              </p>
            )}
          </div>
        </div>

        {/* Right: Booking Card */}
        <aside className="card-surface p-6 sticky top-24 animate-fade-up">
          <div className="flex items-center justify-between mb-5 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Book Appointment</h2>
              <p className="text-xs text-slate-500 mt-0.5">Select date and available time slot</p>
            </div>
            <span className="text-lg font-extrabold text-teal-700">
              {formatMoney(doctor.consultationFee)}
            </span>
          </div>

          <form onSubmit={handleBook} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Preferred Date
              </label>
              <input
                type="date"
                min={getTodayIso()}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                required
                className="input-field"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-700">Available Time Slots</label>
                {!loadingSlots && (
                  <span className="text-[11px] font-semibold text-teal-700">
                    {slots.length} open
                  </span>
                )}
              </div>

              {loadingSlots ? (
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div key={n} className="h-9 rounded-xl skeleton" />
                  ))}
                </div>
              ) : slots.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-500 ring-1 ring-slate-200/70">
                  No open slots on this date. Please choose another day.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {slots.map((slot) => {
                    const isSelected = selectedSlot?.startTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-teal-700 text-white shadow-sm ring-2 ring-teal-700 ring-offset-1'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-teal-400 hover:text-teal-700 hover:bg-teal-50/50'
                        }`}
                      >
                        {formatTime(slot.startTime)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Symptoms / Reason for Visit
              </label>
              <textarea
                rows={3}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Briefly describe your symptoms or reason for consultation..."
                className="input-field resize-none"
              />
            </div>

            {selectedSlot && (
              <div className="p-3 rounded-xl bg-teal-50/80 ring-1 ring-teal-200/80 text-xs text-teal-900">
                Selected: <span className="font-bold">{formatDate(selectedDate)}</span> at{' '}
                <span className="font-bold">{formatTime(selectedSlot.startTime)}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={booking || !selectedSlot || (isAuthenticated && user.role !== 'PATIENT')}
              className="btn-primary w-full py-3"
            >
              {booking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Booking Slot...
                </>
              ) : isAuthenticated && user.role !== 'PATIENT' ? (
                'Patient Account Required'
              ) : (
                'Confirm Booking'
              )}
            </button>

            {!isAuthenticated && (
              <p className="text-[11px] text-center text-slate-500">
                You'll be asked to{' '}
                <Link to="/login" className="text-teal-700 font-semibold hover:underline">
                  sign in
                </Link>{' '}
                before finalizing your appointment.
              </p>
            )}
          </form>
        </aside>
      </div>
    </div>
  );
}
