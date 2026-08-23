import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// In-memory token store for demonstration / testing session
interface TokenStore {
  accessToken: string | null;
  refreshToken: string | null;
  tokenType: string | null;
  expiresIn: number | null;
  refreshTokenExpiresIn: number | null;
  idToken: string | null;
  realmId: string | null;
  updatedAt: number | null;
}

let activeTokens: TokenStore = {
  accessToken: null,
  refreshToken: null,
  tokenType: null,
  expiresIn: null,
  refreshTokenExpiresIn: null,
  idToken: null,
  realmId: null,
  updatedAt: null,
};

// Intuit Sandbox & OAuth Base Endpoints
const INTUIT_AUTH_ENDPOINT = 'https://appcenter.intuit.com/connect/oauth2';
const INTUIT_TOKEN_ENDPOINT = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';
const INTUIT_USERINFO_ENDPOINT = 'https://sandbox-accounts.platform.intuit.com/v1/openid_connect/userinfo';
const INTUIT_ACCOUNTING_BASE = 'https://sandbox-quickbooks.api.intuit.com';
const INTUIT_PAYMENTS_BASE = 'https://sandbox.api.intuit.com';

function getCredentials(clientSecretOverride?: string) {
  const clientId = process.env.INTUIT_CLIENT_ID || 'ABySM9kH7sQ0wfw8Mb3SB30DqWCRQNG6cDQMQVf5gSMvugU5n8';
  const clientSecret = clientSecretOverride || process.env.INTUIT_CLIENT_SECRET || '';
  const redirectUri = process.env.INTUIT_REDIRECT_URI || 'https://developer.intuit.com/app/developer/quickstart';
  return { clientId, clientSecret, redirectUri };
}

// 1. Get Config Status
app.get('/api/intuit/config', (req, res) => {
  const { clientId, clientSecret, redirectUri } = getCredentials();
  res.json({
    clientId,
    hasClientSecret: Boolean(clientSecret && clientSecret.trim().length > 0),
    redirectUri,
    environment: process.env.INTUIT_ENVIRONMENT || 'sandbox',
    activeTokens: {
      hasAccessToken: Boolean(activeTokens.accessToken),
      hasRefreshToken: Boolean(activeTokens.refreshToken),
      realmId: activeTokens.realmId,
      expiresIn: activeTokens.expiresIn,
      updatedAt: activeTokens.updatedAt,
    }
  });
});

// 2. Generate Auth URL
app.post('/api/intuit/auth-url', (req, res) => {
  const { customClientId, customRedirectUri, customScopes } = req.body || {};
  const { clientId, redirectUri } = getCredentials();
  const actualClientId = customClientId || clientId;
  const actualRedirectUri = customRedirectUri || redirectUri;
  const scopes = customScopes || 'com.intuit.quickbooks.accounting com.intuit.quickbooks.payment openid profile email phone address';

  const state = crypto.randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: actualClientId,
    response_type: 'code',
    scope: scopes,
    redirect_uri: actualRedirectUri,
    state: state,
  });

  const authUrl = `${INTUIT_AUTH_ENDPOINT}?${params.toString()}`;
  res.json({
    authUrl,
    state,
    clientId: actualClientId,
    redirectUri: actualRedirectUri,
    scopes,
  });
});

// 3. Exchange Authorization Code for Tokens
app.post('/api/intuit/exchange-token', async (req, res) => {
  try {
    const { code, realmId, redirectUriOverride, clientSecretOverride, clientIdOverride } = req.body;
    if (!code) {
      return res.status(400).json({ error: 'Authorization code is required' });
    }

    const { clientId, clientSecret, redirectUri } = getCredentials(clientSecretOverride);
    const finalClientId = clientIdOverride || clientId;
    const finalSecret = clientSecretOverride || clientSecret;
    const finalRedirectUri = redirectUriOverride || redirectUri;

    if (!finalSecret) {
      return res.status(400).json({
        error: 'Missing Client Secret. Please set INTUIT_CLIENT_SECRET in .env or provide it in the input field.'
      });
    }

    const basicAuth = Buffer.from(`${finalClientId}:${finalSecret}`).toString('base64');
    const bodyParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code: code.trim(),
      redirect_uri: finalRedirectUri,
    });

    const response = await fetch(INTUIT_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: bodyParams.toString(),
    });

    const data: any = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error || 'Token exchange failed',
        error_description: data.error_description || JSON.stringify(data),
        raw: data,
      });
    }

    // Save tokens in session
    activeTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      tokenType: data.token_type,
      expiresIn: data.expires_in,
      refreshTokenExpiresIn: data.x_refresh_token_expires_in,
      idToken: data.id_token || null,
      realmId: realmId || null,
      updatedAt: Date.now(),
    };

    let decodedIdToken = null;
    if (data.id_token) {
      try {
        const parts = data.id_token.split('.');
        if (parts.length === 3) {
          decodedIdToken = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
        }
      } catch (e) {
        // ignore decode error
      }
    }

    return res.json({
      success: true,
      tokens: {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_type: data.token_type,
        expires_in: data.expires_in,
        x_refresh_token_expires_in: data.x_refresh_token_expires_in,
        id_token: data.id_token,
        decodedIdToken,
        realmId: realmId || null,
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error during token exchange', message: err.message });
  }
});

// 4. Refresh Token
app.post('/api/intuit/refresh-token', async (req, res) => {
  try {
    const { refreshToken, clientSecretOverride, clientIdOverride } = req.body;
    const tokenToUse = refreshToken || activeTokens.refreshToken;

    if (!tokenToUse) {
      return res.status(400).json({ error: 'No refresh token provided or found in session' });
    }

    const { clientId, clientSecret } = getCredentials(clientSecretOverride);
    const finalClientId = clientIdOverride || clientId;
    const finalSecret = clientSecretOverride || clientSecret;

    if (!finalSecret) {
      return res.status(400).json({
        error: 'Missing Client Secret. Please set INTUIT_CLIENT_SECRET in .env or provide it in the input.'
      });
    }

    const basicAuth = Buffer.from(`${finalClientId}:${finalSecret}`).toString('base64');
    const bodyParams = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: tokenToUse.trim(),
    });

    const response = await fetch(INTUIT_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
      },
      body: bodyParams.toString(),
    });

    const data: any = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error || 'Token refresh failed',
        error_description: data.error_description || JSON.stringify(data),
        raw: data,
      });
    }

    activeTokens.accessToken = data.access_token;
    activeTokens.refreshToken = data.refresh_token;
    activeTokens.expiresIn = data.expires_in;
    activeTokens.refreshTokenExpiresIn = data.x_refresh_token_expires_in;
    activeTokens.updatedAt = Date.now();

    return res.json({
      success: true,
      tokens: {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        token_type: data.token_type,
        expires_in: data.expires_in,
        x_refresh_token_expires_in: data.x_refresh_token_expires_in,
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error during token refresh', message: err.message });
  }
});

// 5. Get Company Info (QBO Accounting API)
app.post('/api/intuit/company-info', async (req, res) => {
  try {
    const { accessToken, realmId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    const realm = realmId || activeTokens.realmId;

    if (!token) {
      return res.status(400).json({ error: 'Access token is required' });
    }
    if (!realm) {
      return res.status(400).json({ error: 'Company realmId is required to query Accounting API' });
    }

    const endpoint = `${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/companyinfo/${realm}`;
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error fetching company info', message: err.message });
  }
});

// 6. Get User Info (OpenID Connect)
app.post('/api/intuit/user-info', async (req, res) => {
  try {
    const { accessToken } = req.body;
    const token = accessToken || activeTokens.accessToken;

    if (!token) {
      return res.status(400).json({ error: 'Access token is required' });
    }

    const response = await fetch(INTUIT_USERINFO_ENDPOINT, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint: INTUIT_USERINFO_ENDPOINT,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error fetching user info', message: err.message });
  }
});

// 7. Create Test Charge (QuickBooks Payments API)
app.post('/api/intuit/create-charge', async (req, res) => {
  try {
    const { accessToken, amount, currency, description } = req.body;
    const token = accessToken || activeTokens.accessToken;

    if (!token) {
      return res.status(400).json({ error: 'Access token is required' });
    }

    const endpoint = `${INTUIT_PAYMENTS_BASE}/quickbooks/v4/payments/charges`;
    const requestId = crypto.randomUUID();

    const payload = {
      amount: amount || '10.50',
      currency: currency || 'USD',
      description: description || 'Sandbox Test Charge from Scaffold Runner',
      cardOnFile: false,
      context: {
        mobile: 'false',
        isEcommerce: 'true',
      },
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Request-Id': requestId,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      requestId,
      sentPayload: payload,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error executing test charge', message: err.message });
  }
});

// 8. BankAccounts API - List Bank Accounts
app.post('/api/intuit/bank-accounts/list', async (req, res) => {
  try {
    const { accessToken, customerId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!customerId) return res.status(400).json({ error: 'Customer ID or Realm ID is required' });

    const endpoint = `${INTUIT_PAYMENTS_BASE}/quickbooks/v4/customers/${customerId}/bank-accounts`;
    const requestId = crypto.randomUUID();

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Request-Id': requestId,
      },
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      requestId,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error listing bank accounts', message: err.message });
  }
});

// 9. BankAccounts API - Get Bank Account Detail
app.post('/api/intuit/bank-accounts/detail', async (req, res) => {
  try {
    const { accessToken, customerId, bankAccountId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!customerId) return res.status(400).json({ error: 'Customer ID is required' });
    if (!bankAccountId) return res.status(400).json({ error: 'Bank Account ID is required' });

    const endpoint = `${INTUIT_PAYMENTS_BASE}/quickbooks/v4/customers/${customerId}/bank-accounts/${bankAccountId}`;
    const requestId = crypto.randomUUID();

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Request-Id': requestId,
      },
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      requestId,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error fetching bank account detail', message: err.message });
  }
});

// 10. BankAccounts API - Create Bank Account
app.post('/api/intuit/bank-accounts/create', async (req, res) => {
  try {
    const { accessToken, customerId, name, accountNumber, phone, accountType, routingNumber, defaultAccount, country, inputType, bankCode, requestId: customRequestId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!customerId) return res.status(400).json({ error: 'Customer ID is required' });

    const endpoint = `${INTUIT_PAYMENTS_BASE}/quickbooks/v4/customers/${customerId}/bank-accounts`;
    const requestId = customRequestId || crypto.randomUUID();

    const payload: any = {
      name: name || 'Richard Jones',
      accountNumber: accountNumber || '4534',
      phone: phone || '6047296480',
      accountType: accountType || 'PERSONAL_CHECKING',
      routingNumber: routingNumber || '123456789',
    };
    if (defaultAccount !== undefined) payload.default = Boolean(defaultAccount);
    if (country) payload.country = country;
    if (inputType) payload.inputType = inputType;
    if (bankCode) payload.bankCode = bankCode;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Request-Id': requestId,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      requestId,
      sentPayload: payload,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error creating bank account', message: err.message });
  }
});

// 11. BankAccounts API - Create Bank Account From Token
app.post('/api/intuit/bank-accounts/create-from-token', async (req, res) => {
  try {
    const { accessToken, customerId, tokenValue, requestId: customRequestId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!customerId) return res.status(400).json({ error: 'Customer ID is required' });
    if (!tokenValue) return res.status(400).json({ error: 'Token value is required' });

    const endpoint = `${INTUIT_PAYMENTS_BASE}/quickbooks/v4/customers/${customerId}/bank-accounts/createFromToken`;
    const requestId = customRequestId || crypto.randomUUID();

    const payload = { value: tokenValue };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Request-Id': requestId,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      requestId,
      sentPayload: payload,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error creating bank account from token', message: err.message });
  }
});

// 12. BankAccounts API - Delete Bank Account
app.post('/api/intuit/bank-accounts/delete', async (req, res) => {
  try {
    const { accessToken, customerId, bankAccountId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!customerId) return res.status(400).json({ error: 'Customer ID is required' });
    if (!bankAccountId) return res.status(400).json({ error: 'Bank Account ID is required' });

    const endpoint = `${INTUIT_PAYMENTS_BASE}/quickbooks/v4/customers/${customerId}/bank-accounts/${bankAccountId}`;
    const requestId = crypto.randomUUID();

    const response = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Request-Id': requestId,
      },
    });

    const data = response.status === 204 || response.headers.get('content-length') === '0' 
      ? { success: true, message: 'Bank account successfully deleted' } 
      : await response.json().catch(() => ({ success: true }));

    return res.status(response.status).json({
      status: response.status,
      endpoint,
      requestId,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error deleting bank account', message: err.message });
  }
});

// 13. QBO Accounting - Query Accounts
app.post('/api/intuit/accounts/query', async (req, res) => {
  try {
    const { accessToken, realmId, query } = req.body;
    const token = accessToken || activeTokens.accessToken;
    const realm = realmId || activeTokens.realmId;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!realm) return res.status(400).json({ error: 'Realm ID is required' });

    const sqlQuery = query || 'SELECT * FROM Account MAXRESULTS 50';
    const endpoint = `${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/query?query=${encodeURIComponent(sqlQuery)}&minorversion=75`;

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      query: sqlQuery,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error querying accounts', message: err.message });
  }
});

// 14. QBO Accounting - Read Account By ID
app.post('/api/intuit/accounts/read', async (req, res) => {
  try {
    const { accessToken, realmId, accountId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    const realm = realmId || activeTokens.realmId;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!realm) return res.status(400).json({ error: 'Realm ID is required' });
    if (!accountId) return res.status(400).json({ error: 'Account ID is required' });

    const endpoint = `${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/account/${accountId}?minorversion=75`;

    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error reading account detail', message: err.message });
  }
});

// 15. QBO Accounting - Create Account
app.post('/api/intuit/accounts/create', async (req, res) => {
  try {
    const { accessToken, realmId, name, accountType, accountSubType, acctNum, description, active } = req.body;
    const token = accessToken || activeTokens.accessToken;
    const realm = realmId || activeTokens.realmId;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!realm) return res.status(400).json({ error: 'Realm ID is required' });
    if (!name) return res.status(400).json({ error: 'Account Name is required' });

    const endpoint = `${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/account?minorversion=75`;
    const payload: any = {
      Name: name,
      AccountType: accountType || 'Expense',
      AccountSubType: accountSubType || 'Advertising',
    };
    if (acctNum) payload.AcctNum = acctNum;
    if (description) payload.Description = description;
    if (active !== undefined) payload.Active = Boolean(active);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      sentPayload: payload,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error creating account', message: err.message });
  }
});

// 16. QBO Accounting - Full Update Account (or Deactivate via Active: false)
app.post('/api/intuit/accounts/update', async (req, res) => {
  try {
    const { accessToken, realmId, id, syncToken, name, accountType, accountSubType, acctNum, description, active } = req.body;
    const token = accessToken || activeTokens.accessToken;
    const realm = realmId || activeTokens.realmId;
    if (!token) return res.status(400).json({ error: 'Access token is required' });
    if (!realm) return res.status(400).json({ error: 'Realm ID is required' });
    if (!id) return res.status(400).json({ error: 'Account ID is required' });
    if (!syncToken) return res.status(400).json({ error: 'SyncToken is required for update' });

    const endpoint = `${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/account?minorversion=75`;
    const payload: any = {
      Id: id,
      SyncToken: syncToken,
      Name: name || 'Updated Account',
      AccountType: accountType || 'Expense',
      AccountSubType: accountSubType || 'Advertising',
    };
    if (acctNum) payload.AcctNum = acctNum;
    if (description) payload.Description = description;
    if (active !== undefined) payload.Active = Boolean(active);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    return res.status(response.status).json({
      status: response.status,
      endpoint,
      sentPayload: payload,
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error updating account', message: err.message });
  }
});

// 17. Autonomous Sync - Pull All QuickBooks Data
app.post('/api/intuit/pull-all', async (req, res) => {
  try {
    const { accessToken, realmId } = req.body;
    const token = accessToken || activeTokens.accessToken;
    const realm = realmId || activeTokens.realmId;
    if (!token) return res.status(400).json({ error: 'Access token is required. Please authenticate or provide a token.' });
    if (!realm) return res.status(400).json({ error: 'Realm ID is required. Please provide your QuickBooks Realm ID.' });

    const headers = {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
    };

    // Helper fetcher
    const fetchSafe = async (url: string) => {
      try {
        const r = await fetch(url, { headers });
        const json = await r.json();
        return { status: r.status, ok: r.ok, data: json };
      } catch (e: any) {
        return { status: 500, ok: false, error: e.message };
      }
    };

    const [companyInfo, accounts, bankAccounts, customers, invoices, payments] = await Promise.all([
      fetchSafe(`${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/companyinfo/${realm}`),
      fetchSafe(`${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/query?query=${encodeURIComponent('SELECT * FROM Account MAXRESULTS 100')}&minorversion=75`),
      fetchSafe(`https://sandbox.api.intuit.com/quickbooks/v4/customers/${realm}/bank-accounts`),
      fetchSafe(`${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/query?query=${encodeURIComponent('SELECT * FROM Customer MAXRESULTS 100')}&minorversion=75`),
      fetchSafe(`${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/query?query=${encodeURIComponent('SELECT * FROM Invoice MAXRESULTS 50')}&minorversion=75`),
      fetchSafe(`${INTUIT_ACCOUNTING_BASE}/v3/company/${realm}/query?query=${encodeURIComponent('SELECT * FROM Payment MAXRESULTS 50')}&minorversion=75`),
    ]);

    return res.json({
      success: true,
      pulledAt: new Date().toISOString(),
      realmId: realm,
      summary: {
        companyName: companyInfo.data?.CompanyInfo?.CompanyName || 'Unknown Company',
        accountsCount: accounts.data?.QueryResponse?.Account?.length || 0,
        bankAccountsCount: Array.isArray(bankAccounts.data) ? bankAccounts.data.length : (bankAccounts.data?.bankAccounts?.length || 0),
        customersCount: customers.data?.QueryResponse?.Customer?.length || 0,
        invoicesCount: invoices.data?.QueryResponse?.Invoice?.length || 0,
        paymentsCount: payments.data?.QueryResponse?.Payment?.length || 0,
      },
      data: {
        companyInfo,
        accounts,
        bankAccounts,
        customers,
        invoices,
        payments,
      }
    });
  } catch (err: any) {
    return res.status(500).json({ error: 'Server error during autonomous sync', message: err.message });
  }
});

// Direct Session Reset / Set
app.post('/api/intuit/set-tokens', (req, res) => {
  const { accessToken, refreshToken, realmId, expiresIn } = req.body;
  activeTokens = {
    accessToken: accessToken || null,
    refreshToken: refreshToken || null,
    tokenType: 'bearer',
    expiresIn: expiresIn || 3600,
    refreshTokenExpiresIn: 8726400,
    idToken: null,
    realmId: realmId || null,
    updatedAt: Date.now(),
  };
  res.json({ success: true, activeTokens });
});

app.post('/api/intuit/clear-session', (req, res) => {
  activeTokens = {
    accessToken: null,
    refreshToken: null,
    tokenType: null,
    expiresIn: null,
    refreshTokenExpiresIn: null,
    idToken: null,
    realmId: null,
    updatedAt: null,
  };
  res.json({ success: true, message: 'Session cleared' });
});

// Vite middleware & Static serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`QuickBooks OAuth Server running on http://localhost:${PORT}`);
  });
}

startServer();
