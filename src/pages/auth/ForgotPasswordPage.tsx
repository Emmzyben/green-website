import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '../../utils/passwordPolicy';
import AuthSplitLayout from '../../components/landing/AuthSplitLayout';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setMessage(
        'If an active account matches that email, a reset code was sent to the email. Check your email inbox and spam folder'
      );
      setStep('reset');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStrongPassword(newPassword)) {
      setError(PASSWORD_POLICY_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim(),
        otp: otp.trim(),
        password: newPassword,
        confirmPassword: newPassword,
      });
      navigate('/login');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      title="Recover Your Account."
      subtitle="Enter your registered email address to receive a verification code and reset your password."
    >
      <div className="text-center mb-4">
        <h4 className="text-uppercase text-primary">Account Recovery</h4>
        <h2 className="mb-2">Reset Your Password</h2>
        <p className="text-muted mb-0">Recover access to your Doctor or Hospital account</p>
      </div>

                {error && (
                  <div className="alert alert-danger" role="alert">
                    {error}
                  </div>
                )}
                {message && (
                  <div className="alert alert-success" role="alert">
                    {message}
                  </div>
                )}

                {step === 'request' ? (
                  <form onSubmit={handleRequest}>
                    <div className="row g-4">
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="email"
                            className="form-control bg-light border-0"
                            id="resetEmail"
                            placeholder="Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoCapitalize="none"
                            autoComplete="email"
                            required
                          />
                          <label htmlFor="resetEmail">Email Address</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-primary w-100 py-3 rounded-pill"
                        >
                          {loading ? 'Sending Code...' : 'Send Reset Code'}
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleReset}>
                    <div className="row g-4">
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="text"
                            className="form-control bg-light border-0"
                            id="resetOtp"
                            placeholder="Reset Code (OTP)"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            required
                          />
                          <label htmlFor="resetOtp">Reset Code (OTP)</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="password"
                            className="form-control bg-light border-0"
                            id="newPassword"
                            placeholder="New Password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                          />
                          <label htmlFor="newPassword">New Password</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <div className="form-floating">
                          <input
                            type="password"
                            className="form-control bg-light border-0"
                            id="confirmPassword"
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                          />
                          <label htmlFor="confirmPassword">Confirm Password</label>
                        </div>
                      </div>
                      <div className="col-12">
                        <button
                          type="submit"
                          disabled={loading}
                          className="btn btn-primary w-100 py-3 rounded-pill"
                        >
                          {loading ? 'Resetting...' : 'Reset Password'}
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="text-center mt-4">
                  <Link to="/login" className="text-primary fw-bold text-decoration-none">
                    <i className="fas fa-arrow-left me-2"></i>Back to Login
                  </Link>
                </div>
    </AuthSplitLayout>
  );
}
