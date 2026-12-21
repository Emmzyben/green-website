import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../../utils/passwordPolicy';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
import LandingLayout from '../../components/landing/LandingLayout';
import PageHeader from '../../components/landing/PageHeader';
import AuthSplitLayout from '../../components/landing/AuthSplitLayout';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [role, setRole] = useState<'provider' | 'doctor'>('provider');
  const [step, setStep] = useState<'init' | 'otp' | 'password' | 'google-link'>('init');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState<number | null>(null);
  const [otp, setOtp] = useState('');
  const [googleCredential, setGoogleCredential] = useState('');
  const [passwordSetupToken, setPasswordSetupToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const completePortalSession = (data: any, fallbackEmail: string) => {
    const userRole = data.role;
    if (!['provider', 'doctor', 'admin', 'subadmin', 'department_staff'].includes(userRole)) {
      setError('This account type must sign in through the Green mobile app.');
      return;
    }
    const departmentRoutes: Record<string, string> = {
      lab: '/department/lab',
      radiology: '/department/radiology',
      pharmacy: '/department/pharmacy',
    };
    if (userRole === 'department_staff' && !departmentRoutes[data.department]) {
      setError(
        'There is no web dashboard configured for your department yet. Please contact your hospital administrator.'
      );
      return;
    }

    setSession(
      {
        id: data.userId,
        email: data.email || fallbackEmail.trim(),
        role: userRole,
        department: data.department,
        onboarding_step: data.onboardingCompleted ? 'completed' : 'pending',
      },
      data.accessToken,
      data.refreshToken
    );

    if (userRole === 'admin' || userRole === 'subadmin') {
      navigate('/admin');
    } else if (userRole === 'provider') {
      navigate(data.onboardingCompleted ? '/hospital' : '/onboarding/hospital');
    } else if (userRole === 'department_staff') {
      navigate(departmentRoutes[data.department]);
    } else {
      navigate(data.onboardingCompleted ? '/doctor' : '/onboarding/doctor');
    }
  };

  const handleGoogleRegister = async (credential: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/google/register', { credential, role });
      if (res.data?.success && res.data.data) {
        completePortalSession(res.data.data, res.data.data.email || '');
      }
    } catch (err: any) {
      const response = err?.response?.data;
      if (response?.code === 'GOOGLE_LINK_REQUIRED') {
        setGoogleCredential(credential);
        setStep('google-link');
      }
      setError(response?.message || err?.message || 'Google sign-up failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleCredential || !/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/google/link/complete', {
        credential: googleCredential,
        otp: otp.trim(),
      });
      if (res.data?.success && res.data.data) {
        completePortalSession(res.data.data, res.data.data.email || '');
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Could not link this Google account.'
      );
    } finally {
      setLoading(false);
    }
  };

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
      setError(err?.response?.data?.message || err?.message || 'Could not start registration.');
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
        const token = res.data.data?.passwordSetupToken;
        if (typeof token !== 'string' || token.length !== 64) {
          throw new Error('Verification did not return password setup authorization.');
        }
        setPasswordSetupToken(token);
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
    if (!isStrongPassword(password)) {
      setError(PASSWORD_POLICY_MESSAGE);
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
        passwordSetupToken,
        password,
        confirmPassword,
      });
      if (res.data?.success && res.data.data) {
        completePortalSession(res.data.data, email);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not complete registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Join The Green Network."
      subtitle="Register your hospital, clinic, or medical practice to connect with patients and care teams."
    >
      <div className="text-center mb-4">
        <h4 className="text-uppercase text-primary">Create Account</h4>
                  <h2 className="mb-2">Join Green Portal</h2>
                  <p className="text-muted mb-0">
                    Register as a Hospital / Clinic or Doctor
                  </p>
                </div>

                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}

                {step === 'init' && (
                  <>
                    <div className="row g-3 mb-4">
                      <div className="col-6">
                        <button
                          type="button"
                          onClick={() => setRole('provider')}
                          className={`btn w-100 py-3 rounded-pill ${role === 'provider' ? 'btn-primary' : 'btn-outline-secondary'
                            }`}
                        >
                          <i className="fas fa-hospital me-2"></i>Hospital
                        </button>
                      </div>
                      <div className="col-6">
                        <button
                          type="button"
                          onClick={() => setRole('doctor')}
                          className={`btn w-100 py-3 rounded-pill ${role === 'doctor' ? 'btn-primary' : 'btn-outline-secondary'
                            }`}
                        >
                          <i className="fas fa-user-md me-2"></i>Doctor
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleInit}>
                      <div className="row g-4">
                        <div className="col-12">
                          <div className="form-floating">
                            <input
                              type="email"
                              className="form-control bg-light border-0"
                              id="regEmail"
                              placeholder="Email Address"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              autoCapitalize="none"
                              autoComplete="email"
                              required
                            />
                            <label htmlFor="regEmail">Email Address</label>
                          </div>
                        </div>
                        <div className="col-12">
                          <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary w-100 py-3 rounded-pill"
                          >
                            {loading ? 'Sending Code...' : 'Continue with Email'}
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="my-4 text-center text-muted">
                      <span>or register with</span>
                    </div>

                    <div className="d-flex justify-content-center mb-4">
                      <GoogleAuthButton
                        onCredential={handleGoogleRegister}
                        onError={(msg) => setError(msg)}
                        disabled={loading}
                        text="signup_with"
                      />
                    </div>
                  </>
                )}

                {step === 'otp' && (
                  <form onSubmit={handleVerifyOtp}>
                    <div className="row g-4">
                      <div className="col-12">
                        <p className="text-muted text-center mb-0">
                          Enter the 6-digit verification code sent to <strong>{email}</strong>
                        </p>
                      </div>
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="text"
                            className="form-control bg-light border-0"
                            id="regOtp"
                            placeholder="6-Digit Code"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength={6}
                            required
                          />
                          <label htmlFor="regOtp">6-Digit Verification Code</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-primary w-100 py-3 rounded-pill"
                        >
                          {loading ? 'Verifying...' : 'Verify Code'}
                        </button>
                      </div>
                      <div className="col-12 d-flex justify-content-between align-items-center">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => {
                            setError('');
                            setOtp('');
                            setStep('init');
                          }}
                          className="btn btn-link text-secondary p-0 text-decoration-none"
                        >
                          Change Email
                        </button>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={handleInit}
                          className="btn btn-link text-primary fw-bold p-0 text-decoration-none"
                        >
                          Resend Code
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {step === 'password' && (
                  <form onSubmit={handleSetPassword}>
                    <div className="row g-4">
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="password"
                            className="form-control bg-light border-0"
                            id="regPassword"
                            placeholder="Create Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                          />
                          <label htmlFor="regPassword">Create Password</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="password"
                            className="form-control bg-light border-0"
                            id="regConfirmPassword"
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                          />
                          <label htmlFor="regConfirmPassword">Confirm Password</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-primary w-100 py-3 rounded-pill"
                        >
                          {loading ? 'Creating Account...' : 'Complete Registration'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                {step === 'google-link' && (
                  <form onSubmit={handleGoogleLink}>
                    <div className="row g-4">
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="text"
                            className="form-control bg-light border-0"
                            id="googleLinkOtp"
                            placeholder="6-Digit Code"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            maxLength={6}
                            required
                          />
                          <label htmlFor="googleLinkOtp">6-Digit Verification Code</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-primary w-100 py-3 rounded-pill"
                        >
                          {loading ? 'Verifying...' : 'Verify & Link Google Account'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="text-center mt-4">
                  <span className="text-muted">Already have an account? </span>
                  <Link to="/login" className="text-primary fw-bold text-decoration-none">
                    Sign In
                  </Link>
                </div>
    </AuthSplitLayout>
  );
}
