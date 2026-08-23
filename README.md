# 🚀 QuickBooks Online & Payments Full Integration (Enterprise Edition)

> **Major Achievement**: Successfully established a fully connected, end-to-end enterprise bridge with QuickBooks Online and QuickBooks Payments! The entire company sandbox is now fully hooked up, authenticated, queried, and autonomously synced.

---

## 🌟 Executive Summary

This application serves as the ultimate **QuickBooks Sandbox Runner, Scaffolder, and Autonomous Data Hub**. It bridges client-side interactive workflows with secure server-side Express proxies to interface directly with Intuit's QuickBooks Accounting v3, Payments v4, OpenID Connect, and Banking APIs.

---

## 🛠️ Core Capabilities & Architecture

### 1. OAuth 2.0 & Token Lifecycle Manager (Steps 1 & 2)
- **Authorization Code Grant Flow**: Securely initiates authorization with QuickBooks sandbox scopes (`com.intuit.quickbooks.accounting`, `com.intuit.quickbooks.payment`).
- **Token Exchange & Persistence**: Exchanges authorization codes for Access and Refresh tokens via server-side secure endpoints (`/api/intuit/exchange`).
- **Automated Token Refresh**: Refreshes expired access tokens seamlessly with `/api/intuit/refresh`.

### 2. Sandbox API Workbench & Test Runner (Step 3)
- **QBO Accounting API**: 
  - Query Chart of Accounts (`SELECT * FROM Account`).
  - Read Account details by ID.
  - Create new Accounts (Asset, Liability, Equity, Income, Expense).
  - Full Update and Account Deactivation (`Active: false` to hide accounts without deleting).
- **QuickBooks Payments v4**:
  - Secure credit card and e-commerce tokenization.
  - Idempotent charge creation with `Request-Id` headers.
- **BankAccounts v4 API**:
  - List, Get Details, Create, Create From Token, and Delete US-based bank accounts (`PERSONAL_CHECKING`, `BUSINESS_CHECKING`, etc.).

### 3. ⚡ Autonomous Data Pull & Full Sync Engine
- **One-Click Company Extraction**: Autonomously queries and aggregates every primary record in the QuickBooks company in parallel:
  - **Company Info**: Legal name, address, fiscal year, and currency preferences.
  - **Chart of Accounts**: Full balance sheet and income statement ledger accounts.
  - **Bank Accounts**: Stored banking and routing objects.
  - **Customers**: Client directory and contact records.
  - **Invoices & Payments**: Receivables and collected payment ledgers.
- **Real-Time JSON Dashboard**: Instant record counts and full syntax-highlighted payload inspection.

---

## 📂 Project Structure

- `server.ts`: Express backend handling secure Intuit API proxying and token exchange.
- `src/App.tsx`: Main dashboard orchestrating the multi-step runner and sync engine.
- `src/components/`:
  - `AutonomousSync.tsx`: One-click autonomous company-wide data pull.
  - `Step3Apis.tsx`: Interactive API workbench for Accounting, Payments, and BankAccounts.
  - `Step4Refresh.tsx`: Token management and refresh operations.
  - `ScopeReference.tsx`: Complete Intuit Developer API endpoint reference.

---

## 🔒 Security & Best Practices
- **Server-Side Token Secrecy**: Client tokens and credentials are securely proxied through backend routes, keeping client-side exposure minimal.
- **Idempotency**: All payment and banking transactions include cryptographic `Request-Id` headers.
- **Robust Error Handling**: Graceful fallback and detailed status code reporting for all Intuit API responses.

*© 2026 QuickBooks Enterprise Integration Runner. All rights reserved.*
