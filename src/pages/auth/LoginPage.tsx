import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import GoogleAuthButton from '../../components/auth/GoogleAuthButton';
import AuthSplitLayout from '../../components/landing/AuthSplitLayout';

export default function LoginPage() {
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [googleCredential, setGoogleCredential] = useState('');
  const [googleOtp, setGoogleOtp] = useState('');

  const completeLogin = (data: any, fallbackEmail: string) => {
    const { accessToken, refreshToken, role, userId, onboardingCompleted, department } = data;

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
      setError(
        'There is no web dashboard configured for your department yet. Please contact your hospital administrator.'
      );
      return;
    }

    const authUser = {
      id: userId,
      email: data.email || fallbackEmail.trim(),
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
  };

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
        completeLogin(res.data.data, email);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Invalid credentials. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async (credential: string) => {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/google/login', { credential });
      if (res.data?.success && res.data.data) {
        completeLogin(res.data.data, res.data.data.email || '');
      }
    } catch (err: any) {
      const response = err?.response?.data;
      if (response?.code === 'GOOGLE_LINK_REQUIRED') {
        setGoogleCredential(credential);
        setGoogleOtp('');
      }
      setError(response?.message || err?.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleCredential || !/^\d{6}$/.test(googleOtp)) {
      setError('Enter the 6-digit code sent to your email.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/google/link/complete', {
        credential: googleCredential,
        otp: googleOtp,
      });
      if (res.data?.success && res.data.data) {
        completeLogin(res.data.data, res.data.data.email || '');
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || 'Could not link this Google account.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Connected Healthcare, All In One Place."
      subtitle="Sign in to manage hospital operations, doctor schedules, and diagnostic departments in real time."
    >
      <div className="text-center mb-4">
        <h4 className="text-uppercase text-primary">Welcome Back</h4>
        <h2 className="mb-2">Sign In to Green</h2>
        <p className="text-muted mb-0">For Doctors, Hospital Admins, and Department Staff</p>
      </div>

                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}

                {googleCredential ? (
                  <form onSubmit={handleGoogleLink}>
                    <div className="row g-4">
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="text"
                            className="form-control bg-light border-0"
                            id="googleOtp"
                            placeholder="6-digit OTP"
                            value={googleOtp}
                            onChange={(e) => setGoogleOtp(e.target.value)}
                            maxLength={6}
                            required
                          />
                          <label htmlFor="googleOtp">6-Digit Verification Code</label>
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
                      <div className="col-12 text-center">
                        <button
                          type="button"
                          className="btn btn-link text-secondary"
                          onClick={() => setGoogleCredential('')}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleSubmit}>
                    <div className="row g-4">
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="email"
                            className="form-control bg-light border-0"
                            id="loginEmail"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoCapitalize="none"
                            autoComplete="email"
                            required
                          />
                          <label htmlFor="loginEmail">Email Address</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="form-floating position-relative">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            className="form-control bg-light border-0 pe-5"
                            id="loginPassword"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                          />
                          <label htmlFor="loginPassword">Password</label>
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="btn btn-link position-absolute top-50 end-0 translate-middle-y text-muted me-2"
                            aria-label="Toggle password visibility"
                          >
                            <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                          </button>
                        </div>
                      </div>
                      <div className="col-12 d-flex justify-content-end">
                        <Link
                          to="/forgot-password"
                          className="text-primary fw-bold text-decoration-none"
                        >
                          Forgot Password?
                        </Link>
                      </div>
                      <div className="col-12">
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-primary w-100 py-3 rounded-pill"
                        >
                          {loading ? 'Signing In...' : 'Sign In'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="my-4 text-center text-muted">
                  <span>or continue with</span>
                </div>

                <div className="d-flex justify-content-center mb-4">
                  <GoogleAuthButton
                    onCredential={handleGoogleLogin}
                    onError={(msg) => setError(msg)}
                    text="signin_with"
                    disabled={loading}
                  />
                </div>

                <div className="text-center">
                  <span className="text-muted">Don&apos;t have an account? </span>
                  <Link to="/register" className="text-primary fw-bold text-decoration-none">
                    Get Started
                  </Link>
                </div>
    </AuthSplitLayout>
  );
}
