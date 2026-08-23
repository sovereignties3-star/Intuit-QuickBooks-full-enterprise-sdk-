import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Step1Auth } from './components/Step1Auth';
import { Step2Tokens } from './components/Step2Tokens';
import { Step3Apis } from './components/Step3Apis';
import { Step4Refresh } from './components/Step4Refresh';
import { AutonomousSync } from './components/AutonomousSync';
import { CodeGenerator } from './components/CodeGenerator';
import { ScopeReference } from './components/ScopeReference';
import { IntuitConfig, TokenResponse } from './types';
import { CheckCircle2, ChevronRight, RefreshCw, Trash2, Shield, PlayCircle, Code2, BookOpen, Layers, Zap } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'runner' | 'scaffolder' | 'scopes'>('runner');
  const [config, setConfig] = useState<IntuitConfig | null>(null);
  
  // Workflow States
  const [authCode, setAuthCode] = useState('');
  const [realmId, setRealmId] = useState('');
  const [csrfState, setCsrfState] = useState('');
  const [tokens, setTokens] = useState<TokenResponse | null>(null);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/intuit/config');
      const data = await res.json();
      setConfig(data);
      if (data.activeTokens?.realmId) {
        setRealmId(data.activeTokens.realmId);
      }
    } catch (e) {
      console.error('Error fetching config:', e);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleCodeAcquired = (code: string, parsedRealm: string, state?: string) => {
    setAuthCode(code);
    if (parsedRealm) setRealmId(parsedRealm);
    if (state) setCsrfState(state);
    setCurrentStep(2);
  };

  const handleTokensAcquired = (tokenData: TokenResponse) => {
    setTokens(tokenData);
    if (tokenData.realmId) setRealmId(tokenData.realmId);
    setCurrentStep(3);
    fetchConfig();
  };

  const handleTokensRefreshed = (newTokens: TokenResponse) => {
    setTokens((prev) => (prev ? { ...prev, ...newTokens } : newTokens));
    fetchConfig();
  };

  const handleClearSession = async () => {
    try {
      await fetch('/api/intuit/clear-session', { method: 'POST' });
      setAuthCode('');
      setTokens(null);
      setCurrentStep(1);
      fetchConfig();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#C9D1D9] flex flex-col font-sans selection:bg-[#238636]/30 selection:text-white">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        config={config}
        onRefreshConfig={fetchConfig}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Banner / Overview */}
        <div className="bg-[#161B22] rounded-xl border border-[#30363D] p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-semibold text-white tracking-tight">
                QuickBooks Sandbox Scaffolder
              </h1>
              <span className="px-2 py-0.5 text-xs font-semibold rounded bg-[#D29922]/15 text-[#D29922] border border-[#D29922]/30">
                SANDBOX
              </span>
            </div>
            <p className="text-xs text-[#8B949E] max-w-3xl leading-relaxed">
              Step-by-step implementation of the Intuit OAuth 2.0 <code className="font-mono text-[#79C0FF] bg-[#010409] px-1.5 py-0.5 rounded border border-[#30363D]">authorization_code</code> grant flow, secure token rotation, and test sandbox calls for Accounting, OpenID, and Payments.
            </p>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            {tokens && (
              <button
                id="clear-session-btn"
                onClick={handleClearSession}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] hover:border-rose-500/50 bg-[#21262d] hover:bg-rose-950/40 text-[#C9D1D9] hover:text-rose-300 text-xs font-medium transition-colors"
                title="Clear current session tokens"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset Tokens</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Interactive Runner */}
        {activeTab === 'runner' && (
          <div className="space-y-6">
            {/* Step Progression Ribbon */}
            <div className="bg-[#161B22] rounded-xl border border-[#30363D] p-2 shadow-xs overflow-x-auto">
              <div className="flex items-center min-w-[600px] justify-between gap-2">
                {[
                  { num: 1, label: 'Get Auth Code', active: currentStep === 1, done: Boolean(authCode) },
                  { num: 2, label: 'Exchange Tokens', active: currentStep === 2, done: Boolean(tokens?.access_token) },
                  { num: 3, label: 'Call Sandbox APIs', active: currentStep === 3, done: Boolean(tokens?.access_token) },
                  { num: 4, label: 'Refresh Token', active: currentStep === 4, done: false },
                ].map((s) => (
                  <button
                    key={s.num}
                    id={`step-nav-btn-${s.num}`}
                    onClick={() => setCurrentStep(s.num as any)}
                    className={`flex-1 flex items-center justify-center space-x-2 py-2 px-3 rounded-lg text-xs font-medium transition-all ${
                      currentStep === s.num
                        ? 'bg-[#238636] text-white font-semibold shadow-xs border border-[#3FB950]/30'
                        : s.done
                        ? 'text-[#3FB950] bg-[#238636]/15 hover:bg-[#238636]/25 border border-[#238636]/30'
                        : 'text-[#8B949E] hover:bg-[#21262d] border border-transparent'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                      currentStep === s.num
                        ? 'bg-white text-[#161B22]'
                        : s.done
                        ? 'bg-[#238636] text-white'
                        : 'bg-[#21262d] text-[#8B949E] border border-[#30363D]'
                    }`}>
                      {s.done ? <CheckCircle2 className="w-3.5 h-3.5 text-white" /> : s.num}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 1: Authorization Code */}
            <div id="section-step-1">
              <Step1Auth
                clientId={config?.clientId || 'ABySM9kH7sQ0wfw8Mb3SB30DqWCRQNG6cDQMQVf5gSMvugU5n8'}
                redirectUri={config?.redirectUri || 'https://developer.intuit.com/app/developer/quickstart'}
                onCodeAcquired={handleCodeAcquired}
              />
            </div>

            {/* Step 2: Token Exchange */}
            <div id="section-step-2">
              <Step2Tokens
                code={authCode}
                realmId={realmId}
                clientId={config?.clientId || 'ABySM9kH7sQ0wfw8Mb3SB30DqWCRQNG6cDQMQVf5gSMvugU5n8'}
                redirectUri={config?.redirectUri || 'https://developer.intuit.com/app/developer/quickstart'}
                hasEnvSecret={Boolean(config?.hasClientSecret)}
                onTokensAcquired={handleTokensAcquired}
              />
            </div>

            {/* Step 3: Sandbox APIs */}
            <div id="section-step-3">
              <Step3Apis tokens={tokens} />
            </div>

            {/* Autonomous Sync & Full Pull Engine */}
            <div id="section-autonomous-sync">
              <AutonomousSync tokens={tokens} realmId={realmId} />
            </div>

            {/* Step 4: Refresh Token */}
            <div id="section-step-4">
              <Step4Refresh
                tokens={tokens}
                clientId={config?.clientId || 'ABySM9kH7sQ0wfw8Mb3SB30DqWCRQNG6cDQMQVf5gSMvugU5n8'}
                hasEnvSecret={Boolean(config?.hasClientSecret)}
                onTokensRefreshed={handleTokensRefreshed}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Code Scaffolder */}
        {activeTab === 'scaffolder' && (
          <div id="section-code-scaffolder">
            <CodeGenerator />
          </div>
        )}

        {/* Tab 3: Scopes & Matrix */}
        {activeTab === 'scopes' && (
          <div id="section-scopes-reference">
            <ScopeReference />
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-[#30363D] bg-[#0d1117] py-4 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8B949E]">
          <div className="flex items-center space-x-2">
            <span>Intuit QuickBooks Sandbox OAuth 2.0 Integration</span>
            <span>•</span>
            <span>Client ID: <code className="font-mono text-[#79C0FF]">{config?.clientId || 'ABySM9k...'}</code></span>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setActiveTab('scaffolder')}
              className="text-[#8B949E] hover:text-white font-medium transition-colors"
            >
              Export Code
            </button>
            <button
              onClick={() => setActiveTab('scopes')}
              className="text-[#8B949E] hover:text-white font-medium transition-colors"
            >
              Endpoint Matrix
            </button>
            <a
              href="https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#3FB950] hover:underline font-medium"
            >
              Intuit Docs ↗
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
