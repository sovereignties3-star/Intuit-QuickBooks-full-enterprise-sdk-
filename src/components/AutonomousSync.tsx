import React, { useState } from 'react';
import { Zap, Download, RefreshCw, CheckCircle2, AlertCircle, Building2, Users, CreditCard, FileText, Database, Shield, ChevronRight } from 'lucide-react';
import { TokenResponse } from '../types';

interface AutonomousSyncProps {
  tokens: TokenResponse | null;
  realmId: string;
}

export const AutonomousSync: React.FC<AutonomousSyncProps> = ({ tokens, realmId }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<any | null>(null);
  const [customToken, setCustomToken] = useState('');
  const [customRealm, setCustomRealm] = useState(realmId || tokens?.realmId || '');

  const tokenToUse = customToken.trim() || tokens?.access_token || '';
  const realmToUse = customRealm.trim() || tokens?.realmId || '';

  const handlePullAll = async () => {
    if (!tokenToUse) {
      setError('Missing access token. Please complete Step 2 or enter a Bearer token.');
      return;
    }
    if (!realmToUse) {
      setError('Missing Realm ID / Company ID.');
      return;
    }

    setLoading(true);
    setError(null);
    setSyncResult(null);

    try {
      const res = await fetch('/api/intuit/pull-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: tokenToUse,
          realmId: realmToUse,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to pull QuickBooks data');
      } else {
        setSyncResult(data);
      }
    } catch (e: any) {
      setError(e.message || 'Network error during autonomous sync');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#161B22] rounded-xl border border-[#30363D] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-[#30363D] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-[#161B22] via-[#1f242c] to-[#161B22]">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#238636] to-[#2ea043] text-white shadow-md">
            <Zap className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white flex items-center space-x-2">
              <span>Autonomous Data Pull & Full Sync Engine</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase rounded bg-[#238636]/20 text-[#3FB950] border border-[#238636]/30">
                One-Click Sync
              </span>
            </h2>
            <p className="text-xs text-[#8B949E]">
              Autonomously pull and aggregate every single record from your QuickBooks Sandbox (Company Info, Accounts, Bank Accounts, Customers, Invoices, Payments) instantly.
            </p>
          </div>
        </div>

        <button
          id="autonomous-pull-all-btn"
          onClick={handlePullAll}
          disabled={loading}
          className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white text-xs font-bold shadow-lg transition-all transform hover:scale-[1.02] border border-[#3FB950]/40"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Pulling Everything...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Pull All QuickBooks Data Now</span>
            </>
          )}
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Credentials Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#0d1117] p-4 rounded-xl border border-[#30363D]">
          <div>
            <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
              Access Token (Bearer)
            </label>
            <input
              type="text"
              value={customToken}
              onChange={(e) => setCustomToken(e.target.value)}
              placeholder={tokens?.access_token ? 'Using active session token (or paste override)...' : 'Paste access token...'}
              className="w-full px-3 py-2 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
              Company / Realm ID
            </label>
            <input
              type="text"
              value={customRealm}
              onChange={(e) => setCustomRealm(e.target.value)}
              placeholder="e.g. 9341457771341574"
              className="w-full px-3 py-2 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
            />
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Sync Result Dashboard */}
        {syncResult && (
          <div className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#30363D]">
              <div className="flex items-center space-x-2 text-white font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-[#3FB950]" />
                <span>Autonomous Sync Successful — Company: <span className="text-[#79C0FF]">{syncResult.summary.companyName}</span></span>
              </div>
              <div className="text-xs font-mono text-[#8B949E]">
                Pulled at: {new Date(syncResult.pulledAt).toLocaleTimeString()}
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-3.5 bg-[#0d1117] rounded-xl border border-[#30363D] text-center space-y-1">
                <div className="text-[11px] font-semibold text-[#8B949E] uppercase">Company Info</div>
                <div className="text-lg font-bold text-[#3FB950]">1</div>
                <div className="text-[10px] text-[#8B949E] truncate">Active Profile</div>
              </div>

              <div className="p-3.5 bg-[#0d1117] rounded-xl border border-[#30363D] text-center space-y-1">
                <div className="text-[11px] font-semibold text-[#8B949E] uppercase">Accounts</div>
                <div className="text-lg font-bold text-[#79C0FF]">{syncResult.summary.accountsCount}</div>
                <div className="text-[10px] text-[#8B949E] truncate">Chart of Accounts</div>
              </div>

              <div className="p-3.5 bg-[#0d1117] rounded-xl border border-[#30363D] text-center space-y-1">
                <div className="text-[11px] font-semibold text-[#8B949E] uppercase">Bank Accounts</div>
                <div className="text-lg font-bold text-[#D29922]">{syncResult.summary.bankAccountsCount}</div>
                <div className="text-[10px] text-[#8B949E] truncate">QBO v4 Banking</div>
              </div>

              <div className="p-3.5 bg-[#0d1117] rounded-xl border border-[#30363D] text-center space-y-1">
                <div className="text-[11px] font-semibold text-[#8B949E] uppercase">Customers</div>
                <div className="text-lg font-bold text-emerald-400">{syncResult.summary.customersCount}</div>
                <div className="text-[10px] text-[#8B949E] truncate">Client Records</div>
              </div>

              <div className="p-3.5 bg-[#0d1117] rounded-xl border border-[#30363D] text-center space-y-1">
                <div className="text-[11px] font-semibold text-[#8B949E] uppercase">Invoices</div>
                <div className="text-lg font-bold text-purple-400">{syncResult.summary.invoicesCount}</div>
                <div className="text-[10px] text-[#8B949E] truncate">Receivables</div>
              </div>

              <div className="p-3.5 bg-[#0d1117] rounded-xl border border-[#30363D] text-center space-y-1">
                <div className="text-[11px] font-semibold text-[#8B949E] uppercase">Payments</div>
                <div className="text-lg font-bold text-blue-400">{syncResult.summary.paymentsCount}</div>
                <div className="text-[10px] text-[#8B949E] truncate">Collected</div>
              </div>
            </div>

            {/* Detailed Payload Viewer */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider">
                Full JSON Payload (Autonomously Aggregated)
              </div>
              <pre className="p-4 rounded-xl bg-[#010409] border border-[#30363D] text-[#79C0FF] font-mono text-xs overflow-x-auto max-h-96 selection:bg-[#238636]/30">
                {JSON.stringify(syncResult, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
