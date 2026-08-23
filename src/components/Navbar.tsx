import React from 'react';
import { Shield, Key, CheckCircle2, AlertCircle, RefreshCw, Code2, PlayCircle, BookOpen } from 'lucide-react';
import { IntuitConfig } from '../types';

interface NavbarProps {
  activeTab: 'runner' | 'scaffolder' | 'scopes';
  setActiveTab: (tab: 'runner' | 'scaffolder' | 'scopes') => void;
  config: IntuitConfig | null;
  onRefreshConfig: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  config,
  onRefreshConfig,
}) => {
  const hasToken = config?.activeTokens.hasAccessToken;

  return (
    <header className="border-b border-[#30363D] bg-[#161B22]/95 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-lg bg-[#238636] flex items-center justify-center text-white shadow-sm font-bold text-lg">
              qb
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-white tracking-tight text-base">QuickBooks Sandbox</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#238636]/20 text-[#3FB950] border border-[#238636]/40">
                  v2.0 OAuth
                </span>
              </div>
              <p className="text-xs text-[#8B949E] hidden sm:block">Intuit Developer Authorization Code & Sandbox Scaffold</p>
            </div>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center space-x-1 bg-[#0d1117] p-1 rounded-lg border border-[#30363D]">
            <button
              id="tab-runner-btn"
              onClick={() => setActiveTab('runner')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'runner'
                  ? 'bg-[#21262d] text-white shadow-xs border border-[#30363D] font-semibold'
                  : 'text-[#8B949E] hover:text-[#C9D1D9] hover:bg-[#161B22]'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5 text-[#3FB950]" />
              <span>Interactive Runner</span>
            </button>

            <button
              id="tab-scaffolder-btn"
              onClick={() => setActiveTab('scaffolder')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'scaffolder'
                  ? 'bg-[#21262d] text-white shadow-xs border border-[#30363D] font-semibold'
                  : 'text-[#8B949E] hover:text-[#C9D1D9] hover:bg-[#161B22]'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-[#79C0FF]" />
              <span>Code Scaffolds</span>
            </button>

            <button
              id="tab-scopes-btn"
              onClick={() => setActiveTab('scopes')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                activeTab === 'scopes'
                  ? 'bg-[#21262d] text-white shadow-xs border border-[#30363D] font-semibold'
                  : 'text-[#8B949E] hover:text-[#C9D1D9] hover:bg-[#161B22]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#D29922]" />
              <span>Scopes & Docs</span>
            </button>
          </div>

          {/* Environment Status Pills */}
          <div className="flex items-center space-x-2">
            <div className="hidden lg:flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-[#0d1117] border border-[#30363D] text-xs text-[#8B949E]">
              <Key className="w-3 h-3 text-[#8B949E]" />
              <span className="font-mono text-[11px] truncate max-w-[120px] text-[#79C0FF]" title={config?.clientId}>
                {config?.clientId ? `${config.clientId.slice(0, 8)}...` : 'Client ID'}
              </span>
            </div>

            <div className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${
              hasToken 
                ? 'border-[#238636]/40 bg-[#238636]/15 text-[#3FB950]' 
                : 'border-[#30363D] bg-[#0d1117] text-[#8B949E]'
            }`}>
              {hasToken ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-[#3FB950] animate-pulse"></span>
                  <span className="text-[#3FB950]">Token Active</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-[#8B949E]"></span>
                  <span className="text-[#8B949E]">No Active Token</span>
                </>
              )}
            </div>

            <button
              id="refresh-config-btn"
              onClick={onRefreshConfig}
              title="Refresh server status"
              aria-label="Refresh server configuration"
              className="p-1.5 rounded-md text-[#8B949E] hover:text-white hover:bg-[#21262d] border border-transparent hover:border-[#30363D] transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
