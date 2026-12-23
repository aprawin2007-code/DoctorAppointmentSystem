import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, ArrowRight, Stethoscope } from 'lucide-react';
import { getInitials, getSpecializationStyle } from '../utils/formatters';
import { useSettings } from '../context/SettingsContext';

export default function DoctorCard({ doctor }) {
  const { formatMoney } = useSettings();
  const gradient = getSpecializationStyle(doctor.specialization);

  return (
    <article className="card-surface p-5 flex flex-col h-full group hover:-translate-y-1 hover:shadow-elevated hover:ring-teal-200/80">
      <div className="flex items-start gap-4 mb-4">
        <div
          className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} text-white font-bold text-lg flex items-center justify-center shrink-0 shadow-sm`}
        >
          {getInitials(doctor.fullName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-1.5">
            <Stethoscope className="w-3 h-3" />
            {doctor.specialization}
          </div>
          <h3 className="text-base font-bold text-slate-900 truncate group-hover:text-teal-700 transition-colors">
            {doctor.fullName}
          </h3>
        </div>
      </div>

      <p className="text-sm text-slate-600 line-clamp-2 mb-4 flex-1">
        {doctor.bio || 'Dedicated specialist providing compassionate, evidence-based care.'}
      </p>

      <div className="space-y-2 text-xs text-slate-500 mb-5">
        <div className="flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
          <span>{doctor.experienceYears} years experience</span>
        </div>
        {doctor.clinicAddress && (
          <div className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0 mt-0.5" />
            <span className="line-clamp-1">{doctor.clinicAddress}</span>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
            Consultation
          </p>
          <p className="text-lg font-bold text-slate-900">
            {formatMoney(doctor.consultationFee)}
          </p>
        </div>
        <Link
          to={`/doctors/${doctor.id}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 hover:shadow-glow transition-all"
        >
          Book Slot
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </article>
  );
}
