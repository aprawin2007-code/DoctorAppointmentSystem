import React from 'react';
import { Link } from 'react-router-dom';
import { HeartPulse, ShieldCheck, Clock, PhoneCall } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200/70 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-700 to-sky-500 flex items-center justify-center">
                <HeartPulse className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-extrabold text-slate-900">
                Medi<span className="text-teal-700">Book</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500 max-w-sm leading-relaxed">
              Modern healthcare scheduling connecting patients with board-certified specialists.
              Real-time availability, instant booking, and secure records.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-500">
              <li>
                <Link to="/" className="hover:text-teal-700 transition-colors">
                  Browse Doctors
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-teal-700 transition-colors">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-teal-700 transition-colors">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              Trust & Care
            </h4>
            <ul className="space-y-2 text-sm text-slate-500">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                Verified Specialists
              </li>
              <li className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-sky-500" />
                Live Slot Availability
              </li>
              <li className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-teal-600" />
                +1 (555) 100-CARE
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} MediBook Healthcare Scheduling. All rights reserved.</p>
          <p>Spring Boot 3 • React • MySQL 8</p>
        </div>
      </div>
    </footer>
  );
}
