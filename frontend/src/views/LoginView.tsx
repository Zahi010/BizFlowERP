import React, { useState } from 'react';
import { Shield, Lock, Mail, ArrowRight, UserCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginView: React.FC = () => {
  const { login, switchUser, demoUsers } = useAuth();
  const [email, setEmail] = useState('admin@bizflow.in');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Invalid email or password');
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
                  placeholder="admin@bizflow.in"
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
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-hidden focus:border-blue-500"
                />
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

            {/* Quick Demo Credentials Autofill */}
            <div className="pt-2">
              <div className="text-[10px] text-slate-400 font-medium mb-1.5 flex items-center justify-between">
                <span>Quick Fill Demo Credentials:</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('admin@bizflow.in');
                    setPassword('admin123');
                  }}
                  className="px-2 py-1.5 rounded bg-slate-900/60 hover:bg-slate-700/60 border border-slate-700 text-left text-slate-300 transition-colors flex items-center justify-between"
                >
                  <span className="font-semibold text-blue-400">Administrator</span>
                  <span className="text-[10px] text-slate-500 font-mono">admin123</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('client@nexatech.co.in');
                    setPassword('client123');
                  }}
                  className="px-2 py-1.5 rounded bg-indigo-950/40 hover:bg-indigo-900/50 border border-indigo-700/60 text-left text-slate-300 transition-colors flex items-center justify-between"
                >
                  <span className="font-semibold text-indigo-400">Client Portal</span>
                  <span className="text-[10px] text-indigo-400 font-mono">client123</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('rahul.v@bizflow.in');
                    setPassword('admin123');
                  }}
                  className="px-2 py-1.5 rounded bg-slate-900/60 hover:bg-slate-700/60 border border-slate-700 text-left text-slate-300 transition-colors flex items-center justify-between"
                >
                  <span className="font-semibold text-emerald-400">Accountant</span>
                  <span className="text-[10px] text-slate-500 font-mono">admin123</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('vikram.m@bizflow.in');
                    setPassword('admin123');
                  }}
                  className="px-2 py-1.5 rounded bg-slate-900/60 hover:bg-slate-700/60 border border-slate-700 text-left text-slate-300 transition-colors flex items-center justify-between"
                >
                  <span className="font-semibold text-amber-400">Manager</span>
                  <span className="text-[10px] text-slate-500 font-mono">admin123</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('ananya.s@bizflow.in');
                    setPassword('admin123');
                  }}
                  className="px-2 py-1.5 rounded bg-slate-900/60 hover:bg-slate-700/60 border border-slate-700 text-left text-slate-300 transition-colors flex items-center justify-between col-span-2"
                >
                  <span className="font-semibold text-cyan-400">Consultant</span>
                  <span className="text-[10px] text-slate-500 font-mono">admin123</span>
                </button>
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
          BizFlow Enterprise System • PostgreSQL 18 & FastAPI
        </div>
      </div>
    </div>
  );
};
