import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  ShieldCheck,
  CalendarCheck,
  Clock,
  Sparkles,
  Stethoscope,
  RefreshCw,
} from 'lucide-react';
import { doctorApi, extractErrorMessage } from '../services/api';
import DoctorCard from '../components/DoctorCard';
import SkeletonCard from '../components/SkeletonCard';

const SPECIALIZATION_CHIPS = [
  'All',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Neurology',
];

export default function HomePage() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  const fetchDoctors = useCallback(async (specializationQuery) => {
    setLoading(true);
    setError('');
    try {
      const data = await doctorApi.getAll(specializationQuery || undefined);
      setDoctors(data);
    } catch (err) {
      setError(
        extractErrorMessage(err, 'Unable to load doctors. Please make sure the backend server is running.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors('');
  }, [fetchDoctors]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    setActiveFilter(trimmed ? '' : 'All');
    fetchDoctors(trimmed);
  };

  const handleChipClick = (spec) => {
    setActiveFilter(spec);
    if (spec === 'All') {
      setSearchInput('');
      fetchDoctors('');
    } else {
      setSearchInput(spec);
      fetchDoctors(spec);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-mesh border-b border-slate-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-3xl mx-auto text-center animate-fade-up">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 text-teal-700 text-xs font-semibold shadow-sm ring-1 ring-teal-200/70 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-sky-500" />
              Trusted by patients & board-certified physicians
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-slate-900 leading-[1.12] mb-5">
              Book trusted{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-700 to-sky-500">
                medical specialists
              </span>{' '}
              in seconds
            </h1>
            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto mb-9 leading-relaxed">
              Browse verified doctors by specialization, view live open time slots, and manage your
              appointments seamlessly from one clean healthcare platform.
            </p>

            {/* Search Bar */}
            <form
              onSubmit={handleSearch}
              className="max-w-xl mx-auto bg-white p-2 rounded-2xl shadow-elevated ring-1 ring-slate-200/80 flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by specialization (e.g. Cardiology, Dermatology)"
                  className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-slate-50 transition-colors"
                />
              </div>
              <button type="submit" className="btn-primary px-6 py-3 rounded-xl shrink-0">
                Search Doctors
              </button>
            </form>

            {/* Quick Stats / Trust Badges */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-teal-700" />
                </div>
                <span className="font-medium">Verified Specialists</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-sky-50 flex items-center justify-center">
                  <Clock className="w-4 h-4 text-sky-600" />
                </div>
                <span className="font-medium">Real-Time Slots</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <CalendarCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <span className="font-medium">Instant Confirmation</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Doctors Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-1">
              Our Specialists
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {activeFilter && activeFilter !== 'All'
                ? `${activeFilter} Specialists`
                : 'Featured Doctors'}
            </h2>
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-2">
            {SPECIALIZATION_CHIPS.map((chip) => {
              const isActive = activeFilter === chip;
              return (
                <button
                  key={chip}
                  onClick={() => handleChipClick(chip)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-teal-700 text-white shadow-sm'
                      : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-teal-300 hover:text-teal-700'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content States */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <SkeletonCard key={n} />
            ))}
          </div>
        ) : error ? (
          <div className="card-surface p-10 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Stethoscope className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Could not load doctors</h3>
            <p className="text-sm text-slate-500 mb-5">{error}</p>
            <button onClick={() => fetchDoctors(searchInput.trim())} className="btn-primary">
              <RefreshCw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        ) : doctors.length === 0 ? (
          <div className="card-surface p-12 text-center max-w-lg mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-4">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">No doctors found</h3>
            <p className="text-sm text-slate-500 mb-5">
              We couldn't find any specialists matching "{searchInput}". Try another specialization.
            </p>
            <button onClick={() => handleChipClick('All')} className="btn-secondary">
              View All Doctors
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 stagger-children">
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        )}
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
        <div className="card-surface p-8 sm:p-10 bg-gradient-to-br from-teal-800 via-teal-700 to-sky-600 text-white ring-0">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-200 mb-1.5">
              Simple Process
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Your care journey in three easy steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Choose a Specialist',
                desc: 'Filter verified physicians by specialty, experience, fee, and clinic location.',
              },
              {
                step: '02',
                title: 'Pick an Open Slot',
                desc: 'View live availability powered by each doctor’s weekly schedule and reserve instantly.',
              },
              {
                step: '03',
                title: 'Manage Your Visit',
                desc: 'Track confirmation status, share symptoms ahead of time, or cancel effortlessly.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-white/10 backdrop-blur-sm p-5 ring-1 ring-white/20"
              >
                <span className="text-xs font-bold tracking-widest text-teal-200">{item.step}</span>
                <h3 className="text-lg font-bold mt-2 mb-1.5">{item.title}</h3>
                <p className="text-sm text-teal-50/90 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
