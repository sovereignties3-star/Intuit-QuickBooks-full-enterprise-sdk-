import React, { useState } from 'react';
import { Building2, User, CreditCard, Play, Copy, Check, Terminal, Clock, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { TokenResponse } from '../types';

interface Step3ApisProps {
  tokens: TokenResponse | null;
}

type ApiTab = 'accounting' | 'openid' | 'payments' | 'bank-accounts';
type BankAction = 'list' | 'detail' | 'create' | 'createFromToken' | 'delete';

export const Step3Apis: React.FC<Step3ApisProps> = ({ tokens }) => {
  const [activeSubTab, setActiveSubTab] = useState<ApiTab>('accounting');
  
  // Custom states for calls
  const [realmId, setRealmId] = useState(tokens?.realmId || '');

  // Accounting Account states
  type AccountingAction = 'companyInfo' | 'query' | 'read' | 'create' | 'update';
  const [accountingAction, setAccountingAction] = useState<AccountingAction>('companyInfo');
  const [accountQuery, setAccountQuery] = useState('SELECT * FROM Account MAXRESULTS 50');
  const [accountId, setAccountId] = useState('');
  const [accountName, setAccountName] = useState('MyJobs');
  const [accountType, setAccountType] = useState('Asset');
  const [accountSubType, setAccountSubType] = useState('AccountsReceivable');
  const [accountAcctNum, setAccountAcctNum] = useState('');
  const [accountDescription, setAccountDescription] = useState('Chart of accounts tracking');
  const [accountActive, setAccountActive] = useState(true);
  const [accountSyncToken, setAccountSyncToken] = useState('0');
  const [customAccessToken, setCustomAccessToken] = useState('');
  const [chargeAmount, setChargeAmount] = useState('10.50');
  const [chargeCurrency, setChargeCurrency] = useState('USD');
  const [chargeDescription, setChargeDescription] = useState('Sandbox Test Charge from Scaffold Runner');

  // BankAccounts states
  const [bankAction, setBankAction] = useState<BankAction>('list');
  const [bankCustomerId, setBankCustomerId] = useState(tokens?.realmId || '');
  const [bankAccountId, setBankAccountId] = useState('');
  const [bankName, setBankName] = useState('Richard Jones');
  const [bankAccountNumber, setBankAccountNumber] = useState('4534');
  const [bankRoutingNumber, setBankRoutingNumber] = useState('123456789');
  const [bankPhone, setBankPhone] = useState('6047296480');
  const [bankAccountType, setBankAccountType] = useState('PERSONAL_CHECKING');
  const [bankTokenValue, setBankTokenValue] = useState('');

  // Execution states
  const [loading, setLoading] = useState(false);
  const [apiResult, setApiResult] = useState<any | null>(null);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeEndpointUrl, setActiveEndpointUrl] = useState<string>('');

  const tokenToUse = customAccessToken.trim() || tokens?.access_token || '';

  const handleRunCompanyInfo = async () => {
    const finalRealm = realmId || tokens?.realmId;
    if (!tokenToUse) {
      setError('Missing access token. Please complete Step 2 or enter a bearer token.');
      return;
    }
    if (!finalRealm) {
      setError('Missing realmId. Please enter your sandbox company Realm ID.');
      return;
    }

    setLoading(true);
    setError(null);
    setApiResult(null);
    const endpoint = `https://sandbox-quickbooks.api.intuit.com/v3/company/${finalRealm}/companyinfo/${finalRealm}`;
    setActiveEndpointUrl(endpoint);

    try {
      const res = await fetch('/api/intuit/company-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: tokenToUse,
          realmId: finalRealm,
        }),
      });
      const data = await res.json();
      setHttpStatus(res.status);
      setApiResult(data.data || data);
    } catch (e: any) {
      setError(e.message || 'Error executing Company Info request');
    } finally {
      setLoading(false);
    }
  };

  const handleRunAccountingAction = async () => {
    const finalRealm = realmId || tokens?.realmId;
    if (!tokenToUse) {
      setError('Missing access token. Please complete Step 2 or enter a bearer token.');
      return;
    }
    if (!finalRealm) {
      setError('Missing realmId. Please enter your sandbox company Realm ID.');
      return;
    }

    setLoading(true);
    setError(null);
    setApiResult(null);

    let route = '/api/intuit/company-info';
    let endpoint = `https://sandbox-quickbooks.api.intuit.com/v3/company/${finalRealm}/companyinfo/${finalRealm}`;
    let reqBody: any = { accessToken: tokenToUse, realmId: finalRealm };

    if (accountingAction === 'query') {
      route = '/api/intuit/accounts/query';
      endpoint = `https://sandbox-quickbooks.api.intuit.com/v3/company/${finalRealm}/query?query=${encodeURIComponent(accountQuery)}&minorversion=75`;
      reqBody.query = accountQuery;
    } else if (accountingAction === 'read') {
      if (!accountId) {
        setError('Account ID is required to read account detail.');
        setLoading(false);
        return;
      }
      route = '/api/intuit/accounts/read';
      endpoint = `https://sandbox-quickbooks.api.intuit.com/v3/company/${finalRealm}/account/${accountId}?minorversion=75`;
      reqBody.accountId = accountId;
    } else if (accountingAction === 'create') {
      route = '/api/intuit/accounts/create';
      endpoint = `https://sandbox-quickbooks.api.intuit.com/v3/company/${finalRealm}/account?minorversion=75`;
      reqBody = {
        ...reqBody,
        name: accountName,
        accountType,
        accountSubType,
        acctNum: accountAcctNum,
        description: accountDescription,
        active: accountActive,
      };
    } else if (accountingAction === 'update') {
      if (!accountId) {
        setError('Account ID is required for update.');
        setLoading(false);
        return;
      }
      route = '/api/intuit/accounts/update';
      endpoint = `https://sandbox-quickbooks.api.intuit.com/v3/company/${finalRealm}/account?minorversion=75`;
      reqBody = {
        ...reqBody,
        id: accountId,
        syncToken: accountSyncToken,
        name: accountName,
        accountType,
        accountSubType,
        acctNum: accountAcctNum,
        description: accountDescription,
        active: accountActive,
      };
    }

    setActiveEndpointUrl(endpoint);

    try {
      const res = await fetch(route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
      });
      const data = await res.json();
      setHttpStatus(res.status);
      setApiResult(data.data || data);
    } catch (e: any) {
      setError(e.message || 'Error executing Accounting API request');
    } finally {
      setLoading(false);
    }
  };

  const handleRunUserInfo = async () => {
    if (!tokenToUse) {
      setError('Missing access token. Please complete Step 2 or enter a bearer token.');
      return;
    }

    setLoading(true);
    setError(null);
    setApiResult(null);
    const endpoint = 'https://sandbox-accounts.platform.intuit.com/v1/openid_connect/userinfo';
    setActiveEndpointUrl(endpoint);

    try {
      const res = await fetch('/api/intuit/user-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: tokenToUse,
        }),
      });
      const data = await res.json();
      setHttpStatus(res.status);
      setApiResult(data.data || data);
    } catch (e: any) {
      setError(e.message || 'Error executing User Info request');
    } finally {
      setLoading(false);
    }
  };

  const handleRunCreateCharge = async () => {
    if (!tokenToUse) {
      setError('Missing access token. Please complete Step 2 or enter a bearer token.');
      return;
    }

    setLoading(true);
    setError(null);
    setApiResult(null);
    const endpoint = 'https://sandbox.api.intuit.com/quickbooks/v4/payments/charges';
    setActiveEndpointUrl(endpoint);

    try {
      const res = await fetch('/api/intuit/create-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accessToken: tokenToUse,
          amount: chargeAmount,
          currency: chargeCurrency,
          description: chargeDescription,
        }),
      });
      const data = await res.json();
      setHttpStatus(res.status);
      setApiResult(data.data || data);
    } catch (e: any) {
      setError(e.message || 'Error executing Payments charge');
    } finally {
      setLoading(false);
    }
  };

  const handleRunBankAccounts = async () => {
    const custId = bankCustomerId || realmId || tokens?.realmId;
    if (!tokenToUse) {
      setError('Missing access token. Please complete Step 2 or enter a bearer token.');
      return;
    }
    if (!custId) {
      setError('Customer ID / Realm ID is required for BankAccounts API.');
      return;
    }

    setLoading(true);
    setError(null);
    setApiResult(null);

    let route = '/api/intuit/bank-accounts/list';
    let endpoint = `https://sandbox.api.intuit.com/quickbooks/v4/customers/${custId}/bank-accounts`;
    let reqBody: any = { accessToken: tokenToUse, customerId: custId };

    if (bankAction === 'detail') {
      if (!bankAccountId) {
        setError('Bank Account ID is required to get details.');
        setLoading(false);
        return;
      }
      route = '/api/intuit/bank-accounts/detail';
      endpoint = `https://sandbox.api.intuit.com/quickbooks/v4/customers/${custId}/bank-accounts/${bankAccountId}`;
      reqBody.bankAccountId = bankAccountId;
    } else if (bankAction === 'create') {
      route = '/api/intuit/bank-accounts/create';
      endpoint = `https://sandbox.api.intuit.com/quickbooks/v4/customers/${custId}/bank-accounts`;
      reqBody = {
        ...reqBody,
        name: bankName,
        accountNumber: bankAccountNumber,
        routingNumber: bankRoutingNumber,
        phone: bankPhone,
        accountType: bankAccountType,
      };
    } else if (bankAction === 'createFromToken') {
      if (!bankTokenValue) {
        setError('Token value is required for createFromToken.');
        setLoading(false);
        return;
      }
      route = '/api/intuit/bank-accounts/create-from-token';
      endpoint = `https://sandbox.api.intuit.com/quickbooks/v4/customers/${custId}/bank-accounts/createFromToken`;
      reqBody.tokenValue = bankTokenValue;
    } else if (bankAction === 'delete') {
      if (!bankAccountId) {
        setError('Bank Account ID is required to delete.');
        setLoading(false);
        return;
      }
      route = '/api/intuit/bank-accounts/delete';
      endpoint = `https://sandbox.api.intuit.com/quickbooks/v4/customers/${custId}/bank-accounts/${bankAccountId}`;
      reqBody.bankAccountId = bankAccountId;
    }

    setActiveEndpointUrl(endpoint);

    try {
      const res = await fetch(route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
      });
      const data = await res.json();
      setHttpStatus(res.status);
      setApiResult(data.data || data);
    } catch (e: any) {
      setError(e.message || 'Error executing BankAccounts request');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyJson = () => {
    if (apiResult) {
      navigator.clipboard.writeText(JSON.stringify(apiResult, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-[#161B22] rounded-xl border border-[#30363D] shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-[#30363D] flex items-center justify-between bg-[#161B22]">
        <div className="flex items-center space-x-3">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#238636] text-white font-bold text-sm shadow-xs">
            3
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Step 03 — Call Sandbox APIs with Bearer Token</h2>
            <p className="text-xs text-[#8B949E]">Execute verified Intuit Sandbox API requests using header <code className="text-[#79C0FF] font-mono">Authorization: Bearer &lt;access_token&gt;</code></p>
          </div>
        </div>
        <span className="px-2.5 py-1 text-xs font-mono font-medium rounded-full bg-[#1f242c] text-[#79C0FF] border border-[#30363D]">
          API Workbench
        </span>
      </div>

      <div className="p-6 space-y-6">
        {/* Token Presence Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 bg-[#0d1117] border border-[#30363D] rounded-lg text-xs">
          <div className="flex items-center space-x-2">
            <span className="font-semibold text-[#8B949E] uppercase tracking-wider text-[11px]">Active Token:</span>
            {tokens?.access_token ? (
              <span className="font-mono text-[#3FB950] bg-[#238636]/15 px-2 py-0.5 rounded border border-[#238636]/30 truncate max-w-xs">
                {tokens.access_token.slice(0, 24)}...
              </span>
            ) : (
              <span className="text-[#D29922] bg-[#D29922]/15 px-2 py-0.5 rounded border border-[#D29922]/30">
                No active token from Step 2. (Enter below or run Step 2)
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <input
              type="password"
              placeholder="Or paste Bearer Token manually..."
              id="input-step3-custom-token"
              value={customAccessToken}
              onChange={(e) => setCustomAccessToken(e.target.value)}
              className="px-2.5 py-1 text-xs font-mono bg-[#010409] border border-[#30363D] rounded text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF] w-full sm:w-64 placeholder:text-[#8B949E]/50"
            />
          </div>
        </div>

        {/* API Selector Sub-tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            id="subtab-accounting-btn"
            onClick={() => { setActiveSubTab('accounting'); setApiResult(null); setError(null); }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              activeSubTab === 'accounting'
                ? 'border-[#238636] bg-[#238636]/10 ring-1 ring-[#3FB950]/30'
                : 'border-[#30363D] bg-[#0d1117] hover:border-[#484f58]'
            }`}
          >
            <div className="flex items-center space-x-2 text-[#3FB950] font-semibold text-xs mb-1">
              <Building2 className="w-4 h-4" />
              <span>QBO Accounting</span>
            </div>
            <p className="text-xs font-mono text-white">GET Company Info</p>
            <p className="text-[11px] text-[#8B949E] mt-1">/v3/company/&#123;realmId&#125;/companyinfo</p>
          </button>

          <button
            id="subtab-openid-btn"
            onClick={() => { setActiveSubTab('openid'); setApiResult(null); setError(null); }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              activeSubTab === 'openid'
                ? 'border-[#238636] bg-[#238636]/10 ring-1 ring-[#3FB950]/30'
                : 'border-[#30363D] bg-[#0d1117] hover:border-[#484f58]'
            }`}
          >
            <div className="flex items-center space-x-2 text-[#79C0FF] font-semibold text-xs mb-1">
              <User className="w-4 h-4" />
              <span>OpenID Connect</span>
            </div>
            <p className="text-xs font-mono text-white">GET User Info</p>
            <p className="text-[11px] text-[#8B949E] mt-1">/v1/openid_connect/userinfo</p>
          </button>

          <button
            id="subtab-payments-btn"
            onClick={() => { setActiveSubTab('payments'); setApiResult(null); setError(null); }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              activeSubTab === 'payments'
                ? 'border-[#238636] bg-[#238636]/10 ring-1 ring-[#3FB950]/30'
                : 'border-[#30363D] bg-[#0d1117] hover:border-[#484f58]'
            }`}
          >
            <div className="flex items-center space-x-2 text-[#D29922] font-semibold text-xs mb-1">
              <CreditCard className="w-4 h-4" />
              <span>Payments Charges</span>
            </div>
            <p className="text-xs font-mono text-white">POST Create Charge</p>
            <p className="text-[11px] text-[#8B949E] mt-1">/quickbooks/v4/payments/charges</p>
          </button>

          <button
            id="subtab-bankaccounts-btn"
            onClick={() => { setActiveSubTab('bank-accounts'); setApiResult(null); setError(null); }}
            className={`p-3.5 rounded-xl border text-left transition-all ${
              activeSubTab === 'bank-accounts'
                ? 'border-[#238636] bg-[#238636]/10 ring-1 ring-[#3FB950]/30'
                : 'border-[#30363D] bg-[#0d1117] hover:border-[#484f58]'
            }`}
          >
            <div className="flex items-center space-x-2 text-[#3FB950] font-semibold text-xs mb-1">
              <CreditCard className="w-4 h-4" />
              <span>BankAccounts API</span>
            </div>
            <p className="text-xs font-mono text-white">CRUD & Token Bank Accounts</p>
            <p className="text-[11px] text-[#8B949E] mt-1">/quickbooks/v4/customers/.../bank-accounts</p>
          </button>
        </div>

        {/* Selected Endpoint Configuration & Action */}
        <div className="p-4 bg-[#0d1117] rounded-xl border border-[#30363D] space-y-4">
          {activeSubTab === 'accounting' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Accounting Operation / Method
                  </label>
                  <select
                    id="select-accounting-action"
                    value={accountingAction}
                    onChange={(e) => setAccountingAction(e.target.value as AccountingAction)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  >
                    <option value="companyInfo">GET Company Info (/v3/company/:realmId/companyinfo/:realmId)</option>
                    <option value="query">GET Query Accounts (/v3/company/:realmId/query?query=SELECT * FROM Account)</option>
                    <option value="read">GET Read Account by ID (/v3/company/:realmId/account/:accountId)</option>
                    <option value="create">POST Create Account (/v3/company/:realmId/account)</option>
                    <option value="update">POST Full Update / Deactivate Account (/v3/company/:realmId/account)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Sandbox Company Realm ID
                  </label>
                  <input
                    type="text"
                    id="input-step3-realm"
                    value={realmId}
                    onChange={(e) => setRealmId(e.target.value)}
                    placeholder="e.g. 4620816365..."
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  />
                </div>
              </div>

              {accountingAction === 'query' && (
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">SQL Select Statement (query)</label>
                  <input
                    type="text"
                    value={accountQuery}
                    onChange={(e) => setAccountQuery(e.target.value)}
                    placeholder="SELECT * FROM Account MAXRESULTS 50"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                  />
                </div>
              )}

              {(accountingAction === 'read' || accountingAction === 'update') && (
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account ID (accountId)</label>
                  <input
                    type="text"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    placeholder="e.g. 94"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                  />
                </div>
              )}

              {accountingAction === 'update' && (
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">SyncToken (Required for Update / Deactivation)</label>
                  <input
                    type="text"
                    value={accountSyncToken}
                    onChange={(e) => setAccountSyncToken(e.target.value)}
                    placeholder="e.g. 0 or 1"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                  />
                </div>
              )}

              {(accountingAction === 'create' || accountingAction === 'update') && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account Name (no quotes or colons)</label>
                    <input
                      type="text"
                      value={accountName}
                      onChange={(e) => setAccountName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account Type</label>
                    <select
                      value={accountType}
                      onChange={(e) => setAccountType(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    >
                      <option value="Asset">Asset</option>
                      <option value="Liability">Liability</option>
                      <option value="Income">Income</option>
                      <option value="Expense">Expense</option>
                      <option value="Equity">Equity</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account SubType</label>
                    <input
                      type="text"
                      value={accountSubType}
                      onChange={(e) => setAccountSubType(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account Number (AcctNum)</label>
                    <input
                      type="text"
                      value={accountAcctNum}
                      onChange={(e) => setAccountAcctNum(e.target.value)}
                      placeholder="e.g. 1010"
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Active Status (false = deactivate)</label>
                    <select
                      value={accountActive ? 'true' : 'false'}
                      onChange={(e) => setAccountActive(e.target.value === 'true')}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    >
                      <option value="true">Active (true)</option>
                      <option value="false">Inactive / Deactivated (false)</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="text-[11px] font-mono text-[#79C0FF]">
                  {accountingAction === 'companyInfo' && `GET https://sandbox-quickbooks.api.intuit.com/v3/company/${realmId || '{realmId}'}/companyinfo/${realmId || '{realmId}'}`}
                  {accountingAction === 'query' && `GET https://sandbox-quickbooks.api.intuit.com/v3/company/${realmId || '{realmId}'}/query?query=${accountQuery}`}
                  {accountingAction === 'read' && `GET https://sandbox-quickbooks.api.intuit.com/v3/company/${realmId || '{realmId}'}/account/${accountId || '{accountId}'}`}
                  {accountingAction === 'create' && `POST https://sandbox-quickbooks.api.intuit.com/v3/company/${realmId || '{realmId}'}/account`}
                  {accountingAction === 'update' && `POST https://sandbox-quickbooks.api.intuit.com/v3/company/${realmId || '{realmId}'}/account (Update/Deactivate)`}
                </div>
                <button
                  id="run-accounting-action-btn"
                  onClick={accountingAction === 'companyInfo' ? handleRunCompanyInfo : handleRunAccountingAction}
                  disabled={loading}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors border border-[rgba(240,246,252,0.1)]"
                >
                  {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{accountingAction === 'companyInfo' ? 'GET Company Info' : 'Execute Accounting Request'}</span>
                </button>
              </div>
            </div>
          )}

          {activeSubTab === 'openid' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-white">OpenID User Claims Request</h4>
                  <p className="text-xs text-[#8B949E]">Retrieves sub, email, email_verified, given_name, family_name, phone, address</p>
                </div>
                <button
                  id="run-user-info-btn"
                  onClick={handleRunUserInfo}
                  disabled={loading}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors border border-[rgba(240,246,252,0.1)]"
                >
                  {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>GET User Info</span>
                </button>
              </div>
              <div className="text-[11px] font-mono text-[#79C0FF] bg-[#010409] p-2.5 rounded border border-[#30363D]">
                GET https://sandbox-accounts.platform.intuit.com/v1/openid_connect/userinfo
              </div>
            </div>
          )}

          {activeSubTab === 'payments' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Charge Amount
                  </label>
                  <input
                    type="text"
                    id="input-step3-amount"
                    value={chargeAmount}
                    onChange={(e) => setChargeAmount(e.target.value)}
                    placeholder="10.50"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Currency
                  </label>
                  <input
                    type="text"
                    id="input-step3-currency"
                    value={chargeCurrency}
                    onChange={(e) => setChargeCurrency(e.target.value)}
                    placeholder="USD"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  />
                </div>
                <div className="sm:self-end">
                  <button
                    id="run-create-charge-btn"
                    onClick={handleRunCreateCharge}
                    disabled={loading}
                    className="w-full flex items-center justify-center space-x-1.5 px-4 py-2 rounded-lg bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors border border-[rgba(240,246,252,0.1)]"
                  >
                    {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                    <span>POST Test Charge</span>
                  </button>
                </div>
              </div>
              <div className="text-[11px] font-mono text-[#79C0FF] bg-[#010409] p-2.5 rounded border border-[#30363D]">
                POST https://sandbox.api.intuit.com/quickbooks/v4/payments/charges
              </div>
            </div>
          )}

          {activeSubTab === 'bank-accounts' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Bank Operation / Method
                  </label>
                  <select
                    id="select-bank-action"
                    value={bankAction}
                    onChange={(e) => setBankAction(e.target.value as BankAction)}
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  >
                    <option value="list">GET List Bank Accounts (GET /customers/:id/bank-accounts)</option>
                    <option value="detail">GET Bank Account Details (GET /customers/:id/bank-accounts/:bankaccount_id)</option>
                    <option value="create">POST Create Bank Account (POST /customers/:id/bank-accounts)</option>
                    <option value="createFromToken">POST Create From Token (POST /customers/:id/bank-accounts/createFromToken)</option>
                    <option value="delete">DELETE Bank Account (DELETE /customers/:id/bank-accounts/:bankaccount_id)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Customer ID / Realm ID (id)
                  </label>
                  <input
                    type="text"
                    id="input-bank-customer-id"
                    value={bankCustomerId}
                    onChange={(e) => setBankCustomerId(e.target.value)}
                    placeholder="Customer ID or Realm ID"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  />
                </div>
              </div>

              {(bankAction === 'detail' || bankAction === 'delete') && (
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">
                    Bank Account ID (bankaccount_id)
                  </label>
                  <input
                    type="text"
                    id="input-bank-account-id"
                    value={bankAccountId}
                    onChange={(e) => setBankAccountId(e.target.value)}
                    placeholder="e.g. 200161921532106731364534"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9] focus:outline-none focus:border-[#79C0FF]"
                  />
                </div>
              )}

              {bankAction === 'create' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account Holder Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account Number (4-17 digits)</label>
                    <input
                      type="text"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Routing Number (9 digits)</label>
                    <input
                      type="text"
                      value={bankRoutingNumber}
                      onChange={(e) => setBankRoutingNumber(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Phone (10 digits)</label>
                    <input
                      type="text"
                      value={bankPhone}
                      onChange={(e) => setBankPhone(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Account Type</label>
                    <select
                      value={bankAccountType}
                      onChange={(e) => setBankAccountType(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                    >
                      <option value="PERSONAL_CHECKING">PERSONAL_CHECKING</option>
                      <option value="PERSONAL_SAVINGS">PERSONAL_SAVINGS</option>
                      <option value="BUSINESS_CHECKING">BUSINESS_CHECKING</option>
                      <option value="BUSINESS_SAVINGS">BUSINESS_SAVINGS</option>
                    </select>
                  </div>
                </div>
              )}

              {bankAction === 'createFromToken' && (
                <div>
                  <label className="block text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-1.5">Token Value (value)</label>
                  <input
                    type="text"
                    value={bankTokenValue}
                    onChange={(e) => setBankTokenValue(e.target.value)}
                    placeholder="Enter system-generated token ID"
                    className="w-full px-3 py-1.5 text-xs font-mono bg-[#010409] border border-[#30363D] rounded-lg text-[#C9D1D9]"
                  />
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="text-[11px] font-mono text-[#79C0FF]">
                  {bankAction === 'list' && `GET https://sandbox.api.intuit.com/quickbooks/v4/customers/${bankCustomerId || '{id}'}/bank-accounts`}
                  {bankAction === 'detail' && `GET https://sandbox.api.intuit.com/quickbooks/v4/customers/${bankCustomerId || '{id}'}/bank-accounts/${bankAccountId || '{bankaccount_id}'}`}
                  {bankAction === 'create' && `POST https://sandbox.api.intuit.com/quickbooks/v4/customers/${bankCustomerId || '{id}'}/bank-accounts`}
                  {bankAction === 'createFromToken' && `POST https://sandbox.api.intuit.com/quickbooks/v4/customers/${bankCustomerId || '{id}'}/bank-accounts/createFromToken`}
                  {bankAction === 'delete' && `DELETE https://sandbox.api.intuit.com/quickbooks/v4/customers/${bankCustomerId || '{id}'}/bank-accounts/${bankAccountId || '{bankaccount_id}'}`}
                </div>
                <button
                  id="run-bank-accounts-btn"
                  onClick={handleRunBankAccounts}
                  disabled={loading}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#238636] hover:bg-[#2ea043] disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-colors border border-[rgba(240,246,252,0.1)]"
                >
                  {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Execute Bank Account Request</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <div className="p-3 bg-rose-950/40 border border-rose-800/60 rounded-lg text-xs text-rose-300 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">API Error: </span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Live Response Viewer */}
        {apiResult && (
          <div className="bg-[#0d1117] rounded-xl p-5 border border-[#30363D] text-[#C9D1D9] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#30363D] pb-2.5 gap-2">
              <div className="flex items-center space-x-2">
                <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                  httpStatus === 200 || httpStatus === 201
                    ? 'bg-[#238636]/15 text-[#3FB950] border border-[#238636]/30'
                    : 'bg-rose-950 text-rose-300 border border-rose-800'
                }`}>
                  HTTP {httpStatus || 200}
                </span>
                <span className="text-xs font-mono text-[#79C0FF] truncate max-w-md">
                  {activeEndpointUrl}
                </span>
              </div>
              <button
                id="copy-api-response-btn"
                onClick={handleCopyJson}
                className="flex items-center space-x-1 px-2.5 py-1 rounded bg-[#21262d] hover:bg-[#30363d] text-xs text-[#C9D1D9] border border-[#30363D] transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-[#3FB950]" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>
            </div>

            <div className="bg-[#010409] p-3 rounded-lg border border-[#30363D] font-mono text-xs text-[#79C0FF] max-h-96 overflow-y-auto">
              <pre className="text-[11px] leading-relaxed select-all">{JSON.stringify(apiResult, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
