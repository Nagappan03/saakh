# Saakh (साख)

**Your shop's bank record, ready for a loan.** Built for BUILD 2036 (TiE Global Summit 2026), track *The Rise of New India*, by team Orbit 36.

## The problem
Only about 14% of India's MSMEs get formal credit (Deloitte, 2025), and the credit gap is estimated at ₹25 to 30 lakh crore. Most small shops have no ITR or GST history for a lender to read, even when their UPI and bank statements show steady trade for years. Lenders want that evidence in a form they can underwrite; shop owners don't know what lenders look for.

## What Saakh does
Upload six or more months of a bank or UPI statement (CSV or PDF). Saakh's agent:
1. **Reads** every transaction (CSV parser, PDF line parser, Gemini for messy statements).
2. **Classifies** each line: UPI sales, cash deposits, supplier payments, rent, wages, EMIs, bounces, drawings (rules first, Gemini for the unclear ones).
3. **Computes the metrics lenders check**: monthly sales, growth, volatility, digital share, distinct and repeat UPI customers, buyer concentration, average balance, low-balance days, bounces, existing EMIs and monthly surplus.
4. **Scores credit readiness** (0 to 100) across 8 explainable factors, and estimates the loan the business can carry: the lower of the 20%-of-turnover working-capital norm and what the surplus can repay.
5. **Matches schemes**: PM MUDRA (Shishu, Kishore, Tarun, Tarun Plus), CGTMSE, PM SVANidhi, PM Vishwakarma, Stand-Up India and Madhya Pradesh's Mukhyamantri Udyam Kranti Yojana, with the reason for each fit or non-fit.
6. **Writes** a plain summary for the owner in Hindi or English, and a cover note for the loan officer.
7. **Seals** a consented credit file (JSON with a SHA-256 fingerprint) that the owner can share with a lender.

## Architecture
```mermaid
flowchart LR
  O[Shop owner<br/>Hindi or English] -->|CSV / PDF statement| W[Next.js web app]
  W -->|/api/analyze| P[Agent pipeline<br/>Node.js]
  P --> R1[Parse<br/>CSV, PDF text]
  R1 -->|messy PDF| G[(Gemini)]
  P --> C[Classify<br/>rules + Gemini]
  P --> M[Metrics engine]
  M --> S[Readiness score<br/>8 factors]
  M --> L[Loan sizing<br/>WC norm + repayment capacity]
  S & L --> K[Scheme matcher<br/>central + MP schemes]
  K --> N[Narrative<br/>Gemini, with template fallback]
  N --> F[Sealed credit file<br/>consent + SHA-256]
  F --> LO[Lender]
```
Numbers are computed deterministically; Gemini only reads and writes, and is told to use the computed facts only. The app works without a Gemini key, on rules and templates.

## Tech
Next.js 15 (React, TypeScript, Tailwind), Node.js API route, Google Gemini (`@google/genai`), papaparse, pdf-parse. Deployed on Railway.

## Run locally
```
npm install
cp .env.example .env.local   # add GEMINI_API_KEY to enable Gemini
npm run dev                  # http://localhost:3000
```
Sample statements: `npm run samples` regenerates three **fictional** Indore businesses (a kirana store, a poha stall and a namkeen maker) with six months of synthetic transactions, as CSV and PDF.

## Roadmap
Account Aggregator consent flow to pull statements directly, GST and Udyam lookups, WhatsApp intake in Hindi, a lender dashboard and pilots with MP lenders and MSME support centres.

*Saakh estimates readiness; it is not a credit decision. Scheme terms change; confirm with the bank.*
