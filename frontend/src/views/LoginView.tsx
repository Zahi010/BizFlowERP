import React, { useState } from 'react';
import { Shield, Lock, Mail, ArrowRight, UserCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

export const LoginView: React.FC = () => {
  const { login, switchUser, demoUsers } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'code' | 'done'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCode, setForgotCode] = useState('');
  const [forgotNewPwd, setForgotNewPwd] = useState('');
  const [showForgotNewPwd, setShowForgotNewPwd] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [forgotErr, setForgotErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Incorrect credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoClick = (demoUser: any) => {
    switchUser(demoUser.id);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white font-black text-2xl shadow-lg shadow-blue-500/30">
          B
        </div>
        <h2 className="mt-4 text-2xl font-black tracking-tight text-white">BIZFLOW</h2>
        <p className="mt-1 text-xs text-slate-400 font-medium">
          Corporate Services Management ERP • Prototype Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-800/80 backdrop-blur-md py-8 px-6 shadow-2xl rounded-2xl border border-slate-700/80 sm:px-10">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Corporate Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-hidden focus:border-blue-500"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-hidden focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex justify-end mt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotCode('');
                    setForgotNewPwd('');
                    setForgotMsg(null);
                    setForgotErr(null);
                    setForgotStep('email');
                    setIsForgotOpen(true);
                  }}
                  className="text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-md transition-colors flex items-center justify-center space-x-1.5"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In to BizFlow'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="mt-4 pt-4 border-t border-slate-700/80">
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/80 space-y-2.5">
                <div className="text-[11px] font-semibold text-slate-300 text-center">
                  Explore Demo Environment
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin@bizflow.in');
                      setPassword('admin123');
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-center font-semibold text-blue-400 transition-colors"
                  >
                    Administrator
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('aravind@nexatech.co.in');
                      setPassword('client123');
                    }}
                    className="px-3 py-2 rounded-lg bg-indigo-950/50 hover:bg-indigo-900/60 border border-indigo-700/60 text-center font-semibold text-indigo-400 transition-colors"
                  >
                    Client Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('rahul.v@bizflow.in');
                      setPassword('admin123');
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-center font-semibold text-emerald-400 transition-colors"
                  >
                    Accountant
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('vikram.m@bizflow.in');
                      setPassword('admin123');
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-center font-semibold text-amber-400 transition-colors"
                  >
                    Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('ananya.s@bizflow.in');
                      setPassword('admin123');
                    }}
                    className="px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-center font-semibold text-cyan-400 transition-colors col-span-2"
                  >
                    Consultant
                  </button>
                </div>
              </div>
            </div>
          </form>

          {/* 1-Click Role Switcher for instant evaluator demo access (when active) */}
          {demoUsers.length > 0 && (
            <div className="mt-6 pt-6 border-t border-slate-700/80">
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Instant 1-Click Demo Login
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Click any role to log in with pre-configured access rights:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {demoUsers.map((du) => (
                  <button
                    key={du.id}
                    type="button"
                    onClick={() => handleDemoClick(du)}
                    className="text-left p-2 rounded-lg bg-slate-900/80 hover:bg-slate-700/80 border border-slate-700 transition-colors group"
                  >
                    <div className="font-semibold text-slate-200 group-hover:text-blue-400 truncate">
                      {du.role}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">{du.full_name}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 text-center text-[11px] text-slate-500">
          BizFlow Enterprise System
        </div>
      </div>

      {isForgotOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Reset Password</h3>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            {forgotErr && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {forgotErr}
              </div>
            )}
            {forgotMsg && (
              <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
                {forgotMsg}
              </div>
            )}

            {forgotStep === 'email' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setForgotLoading(true);
                  setForgotErr(null);
                  try {
                    const res = await authApi.forgotPassword(forgotEmail);
                    setForgotMsg(res.data.message);
                    setForgotStep('code');
                  } catch (err: any) {
                    setForgotErr(err.response?.data?.detail || 'Failed to send reset code');
                  } finally {
                    setForgotLoading(false);
                  }
                }}
                className="space-y-3 text-xs"
              >
                <p className="text-slate-300">
                  Enter your account email. We will send a 6-digit code valid for 5 minutes.
                </p>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold"
                >
                  {forgotLoading ? 'Sending...' : 'Send 6-Digit Code'}
                </button>
              </form>
            )}

            {forgotStep === 'code' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setForgotLoading(true);
                  setForgotErr(null);
                  try {
                    const res = await authApi.resetPassword({
                      email: forgotEmail,
                      code: forgotCode,
                      new_password: forgotNewPwd,
                    });
                    setForgotMsg(res.data.message);
                    setForgotStep('done');
                  } catch (err: any) {
                    setForgotErr(err.response?.data?.detail || 'Invalid or expired code');
                  } finally {
                    setForgotLoading(false);
                  }
                }}
                className="space-y-3 text-xs"
              >
                <div>
                  <label className="block text-slate-300 mb-1">6-Digit Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white tracking-widest outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">New Password (min 6 chars)</label>
                  <div className="relative">
                    <input
                      type={showForgotNewPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={forgotNewPwd}
                      onChange={(e) => setForgotNewPwd(e.target.value)}
                      className="w-full px-3 pr-9 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotNewPwd((prev) => !prev)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-200 transition-colors"
                      aria-label={showForgotNewPwd ? 'Hide password' : 'Show password'}
                    >
                      {showForgotNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold"
                >
                  {forgotLoading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            )}

            {forgotStep === 'done' && (
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                Back to Login
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
