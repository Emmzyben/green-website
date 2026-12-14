import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Stethoscope, ArrowRight, CheckCircle2 } from 'lucide-react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [role, setRole] = useState<'provider' | 'doctor'>('provider');
  const [step, setStep] = useState<'init' | 'otp' | 'password'>('init');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState<number | null>(null);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Email address is required.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register/init', {
        role,
        email: email.trim(),
      });
      if (res.data?.success && res.data.data?.userId) {
        setUserId(res.data.data.userId);
        setStep('otp');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not start registration.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim() || !userId) {
      setError('Enter the 6-digit verification code sent to your email.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', {
        userId,
        otp: otp.trim(),
      });
      if (res.data?.success) {
        setStep('password');
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/set-password', {
        userId,
        password,
        confirmPassword,
      });
      if (res.data?.success && res.data.data) {
        const { accessToken, refreshToken, role: userRole, userId: uid, onboardingCompleted } =
          res.data.data;
        if (accessToken) {
          setSession(
            {
              id: uid,
              email: email.trim(),
              role: userRole,
              onboarding_step: onboardingCompleted ? 'completed' : 'pending',
            },
            accessToken,
            refreshToken
          );
          navigate(userRole === 'provider' ? '/onboarding/hospital' : '/onboarding/doctor');
        } else {
          navigate('/login');
        }
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not set password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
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
            Create your hospital or doctor account.
          </h1>
          <p className="mt-4 text-emerald-50/90 text-sm leading-relaxed">
            Set up your facility or doctor profile in a few minutes to start managing
            patient visits, wards, and clinical departments.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-black/20 backdrop-blur-xs p-4 border border-white/15">
              <Building2 className="h-5 w-5 text-emerald-300 mb-2" />
              <p className="text-sm font-bold">Hospitals &amp; Clinics</p>
              <p className="text-xs text-emerald-100/85 mt-1">
                Wards, beds, admissions, departments, and ambulance tracking.
              </p>
            </div>
            <div className="rounded-2xl bg-black/20 backdrop-blur-xs p-4 border border-white/15">
              <Stethoscope className="h-5 w-5 text-emerald-300 mb-2" />
              <p className="text-sm font-bold">Doctors</p>
              <p className="text-xs text-emerald-100/85 mt-1">
                Consultation schedules, patient history, notes, and lab orders.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-emerald-100/75">
          Looking for patient booking or ambulance tracking? Use the Green mobile app.
        </p>
      </div>

      {/* Right registration form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#00A86B] transition-colors"
            >
              &larr; Back to Home
            </Link>
            <Link
              to="/login"
              className="text-xs font-bold text-[#00A86B] hover:text-[#008F5B] transition-colors"
            >
              Sign in &rarr;
            </Link>
          </div>
          <div className="flex flex-col items-center text-center gap-3 mb-7">
            <img
              src="/logo.png"
              alt="Green"
              className="h-11 w-auto rounded-xl object-contain"
            />
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 leading-tight">
                Create Portal Account
              </h2>

            </div>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          {step === 'init' && (
            <form onSubmit={handleInit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Select Account Type
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('provider')}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer ${role === 'provider'
                        ? 'border-[#00A86B] bg-[#ECFDF5] ring-1 ring-[#00A86B]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                  >
                    <Building2
                      className={`h-5 w-5 mb-2 ${role === 'provider' ? 'text-[#00A86B]' : 'text-slate-400'
                        }`}
                    />
                    <span className="text-sm font-bold text-slate-900">Hospital / Clinic</span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      Front desk, wards &amp; staff
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('doctor')}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer ${role === 'doctor'
                        ? 'border-[#00A86B] bg-[#ECFDF5] ring-1 ring-[#00A86B]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                  >
                    <Stethoscope
                      className={`h-5 w-5 mb-2 ${role === 'doctor' ? 'text-[#00A86B]' : 'text-slate-400'
                        }`}
                    />
                    <span className="text-sm font-bold text-slate-900">Doctor</span>
                    <span className="text-[11px] text-slate-500 mt-0.5">
                      Consultations &amp; schedules
                    </span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@hospital.com"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#00A86B] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Sending code...' : 'Continue'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-sm text-slate-600">
                We sent a verification code to <strong>{email}</strong>.
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tracking-widest focus:border-[#00A86B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify Code'}
              </button>
            </form>
          )}

          {step === 'password' && (
            <form onSubmit={handleSetPassword} className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#065F46] bg-[#ECFDF5] p-3 rounded-xl border border-[#A7F3D0]">
                <CheckCircle2 className="h-4 w-4 text-[#00A86B]" />
                Email verified! Choose a password to finish setup.
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#00A86B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#00A86B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A86B] px-4 py-3 text-sm font-bold text-white hover:bg-[#008F5B] cursor-pointer"
              >
                {loading ? 'Creating account...' : 'Complete Registration'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#00A86B] hover:text-[#008F5B]">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
