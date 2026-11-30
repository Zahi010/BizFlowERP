import React, { useState, useEffect } from 'react';
import { Search, Building, User, Briefcase, FileText, ArrowRight, Loader2, X } from 'lucide-react';
import { searchApi } from '../../services/api';

interface SearchResultItem {
  id: number;
  title: string;
  subtitle: string;
  link: string;
}

interface SearchResults {
  customers: SearchResultItem[];
  leads: SearchResultItem[];
  applications: SearchResultItem[];
  invoices: SearchResultItem[];
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string, id?: number) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (query.trim().length === 0) {
      setResults(null);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchApi.search(query);
        setResults(res.data);
      } catch (err) {
        console.error('Search error', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (category: string, id: number) => {
    onClose();
    if (category === 'customers') onNavigate('crm_customers', id);
    else if (category === 'leads') onNavigate('crm_leads', id);
    else if (category === 'applications') onNavigate('services', id);
    else if (category === 'invoices') onNavigate('finance_invoices', id);
  };

  const hasAnyResults =
    results &&
    (results.customers.length > 0 ||
      results.leads.length > 0 ||
      results.applications.length > 0 ||
      results.invoices.length > 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 flex min-h-full items-start justify-center p-4 pt-16 sm:p-6 sm:pt-20 pointer-events-none">
        <div
          className="w-full max-w-2xl pointer-events-auto transform overflow-hidden rounded-xl bg-white shadow-2xl transition-all border border-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Search Input */}
          <div className="flex items-center px-4 py-3.5 border-b border-slate-200">
            <Search className="w-5 h-5 text-slate-400 mr-3" />
            <input
              type="text"
              autoFocus
              placeholder="Search across customers, leads, applications, invoices... (Press ESC to close)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden"
            />
            {loading && <Loader2 className="w-4 h-4 text-slate-400 animate-spin mr-2" />}
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Results Area */}
          <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
            {query.length > 0 && !loading && !hasAnyResults && (
              <div className="py-8 text-center text-sm text-slate-500">
                No matching records found for "{query}".
              </div>
            )}

            {results && results.customers.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5" /> Customers
                </div>
                <div className="space-y-1">
                  {results.customers.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => handleSelect('customers', c.id)}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors group"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-800 group-hover:text-blue-600">
                          {c.title}
                        </div>
                        <div className="text-xs text-slate-500">{c.subtitle}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results && results.leads.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Leads
                </div>
                <div className="space-y-1">
                  {results.leads.map((l) => (
                    <div
                      key={l.id}
                      onClick={() => handleSelect('leads', l.id)}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors group"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-800 group-hover:text-blue-600">
                          {l.title}
                        </div>
                        <div className="text-xs text-slate-500">{l.subtitle}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results && results.applications.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5" /> Service Applications
                </div>
                <div className="space-y-1">
                  {results.applications.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => handleSelect('applications', a.id)}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors group"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-800 group-hover:text-blue-600">
                          {a.title}
                        </div>
                        <div className="text-xs text-slate-500">{a.subtitle}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {results && results.invoices.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 mb-2 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> Invoices
                </div>
                <div className="space-y-1">
                  {results.invoices.map((inv) => (
                    <div
                      key={inv.id}
                      onClick={() => handleSelect('invoices', inv.id)}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors group"
                    >
                      <div>
                        <div className="text-sm font-medium text-slate-800 group-hover:text-blue-600">
                          {inv.title}
                        </div>
                        <div className="text-xs text-slate-500">{inv.subtitle}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {query.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-400">
                Type keywords like company name, client name, application number, or invoice code.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
