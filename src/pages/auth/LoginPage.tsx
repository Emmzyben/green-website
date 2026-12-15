import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Stethoscope, Building2, Eye, EyeOff, ArrowRight } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', {
        email: email.trim(),
        password,
      });

      if (res.data?.success && res.data.data) {
        const { accessToken, refreshToken, role, userId, onboardingCompleted, department } = res.data.data;

        if (!['doctor', 'provider', 'admin', 'subadmin', 'department_staff'].includes(role)) {
          setError(
            `This web portal is for Doctors, Hospital Admins, Platform Subadmins, and Department Staff. Please use the Green mobile app for your ${role} account.`
          );
          return;
        }

        const departmentRoutes: Record<string, string> = {
          lab: '/department/lab',
          radiology: '/department/radiology',
          pharmacy: '/department/pharmacy',
        };
        if (role === 'department_staff' && !departmentRoutes[department]) {
          setError('There is no web dashboard configured for your department yet. Please contact your hospital administrator.');
          return;
        }

        const authUser = {
          id: userId,
          email: email.trim(),
          role,
          department,
          onboarding_step: onboardingCompleted ? 'completed' : 'pending',
        };

        setSession(authUser, accessToken, refreshToken);

        if (role === 'admin' || role === 'subadmin') {
          navigate('/admin');
        } else if (role === 'provider') {
          navigate(onboardingCompleted ? '/hospital' : '/onboarding/hospital');
        } else if (role === 'department_staff') {
          navigate(departmentRoutes[department]);
        } else {
          navigate(onboardingCompleted ? '/doctor' : '/onboarding/doctor');
        }
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Left green brand panel with background image */}
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 text-white relative overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: "url('/login-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#064E3B]/92 via-[#065F46]/82 to-[#047857]/78" />

        <div className="relative z-10 flex items-center">
          <img
            src="/logo.png"
            alt="Green"
            className="h-12 w-auto rounded-xl object-contain bg-white/95 px-2.5 py-1.5 shadow-md"
          />
        </div>

        <div className="relative z-10 max-w-md">

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Sign in to your account.
          </h1>
          <div className="mt-8 grid grid-cols-2 gap-8">
            <section>
              <div className="mb-3 flex items-center gap-2.5">
                <Building2 className="h-5 w-5 shrink-0 text-emerald-300" />
                <h2 className="text-sm font-bold">Hospitals &amp; Clinics</h2>
              </div>
              <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-emerald-100/85 marker:text-emerald-300">
                <li>Check in patients and manage bookings</li>
                <li>Track beds, wards, and admissions</li>
                <li>Manage doctors and hospital staff</li>
                <li>Monitor ambulance dispatches</li>
              </ul>
            </section>
            <section>
              <div className="mb-3 flex items-center gap-2.5">
                <Stethoscope className="h-5 w-5 shrink-0 text-emerald-300" />
                <h2 className="text-sm font-bold">Doctors</h2>
              </div>
              <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-emerald-100/85 marker:text-emerald-300">
                <li>Review checked-in patients</li>
                <li>Manage consultation schedules</li>
                <li>Record consultation notes and orders</li>
                <li>Review consultation history and admissions</li>
              </ul>
            </section>
          </div>
        </div>

        <p className="relative z-10 text-xs text-emerald-100/75">
          Looking to book a doctor appointment or book an ambulance? <b style={{ color: '#ffffff',fontSize:'15px' }}>Use the Green mobile app.</b>
        </p>
      </div>

      {/* Right login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-white/70 bg-white/80 backdrop-blur-xl p-8 shadow-sm">
          <div className="mb-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#00A86B] transition-colors"
            >
              &larr; Back to Home
            </Link>
          </div>
          <div className="mb-7">
            <div className="lg:hidden flex items-center mb-5">
              <img
                src="/logo.png"
                alt="Green"
                className="h-11 w-auto object-contain"
              />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">
              Sign in with your doctor, hospital, platform subadmin, or department staff account
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoCapitalize="none"
                autoComplete="email"
                required
                placeholder="doctor@hospital.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#00A86B] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-[#00A86B] hover:text-[#008F5B]"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-[#00A86B] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? 'Signing in...' : 'Sign in'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
            New hospital or doctor?{' '}
            <Link to="/register" className="font-bold text-[#00A86B] hover:text-[#008F5B]">
              Create a portal account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
