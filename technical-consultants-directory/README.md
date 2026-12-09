# StackBridge — Technical Consultants Directory

Full-stack implementation of the BusinessLabs Capstone Project Case Study (**Technical Consultants Directory**).

## Quick Start

1. Build the React frontend:
   ```powershell
   npm run build
   ```
2. Start the Express + SQLite (`node:sqlite`) server:
   ```powershell
   npm start
   ```
3. Open `http://localhost:3000` in your browser.

## Run Automated Smoke Tests

```powershell
npm test
```

## Demo Accounts (Password: `DemoPassword123!`)

- **Admin**: `admin@stackbridge.io` (Billing automation, 3 banners, branded email templates preview & outbox, booking report, contact submissions)
- **Client (US — Stripe USD)**: `client.us@acmesaas.io`
- **Client (India — Razorpay INR)**: `client.in@finscale.in`
- **Tier 4 Exclusive Partner**: `arjun.mehta@stackbridge.io` (34 projects, $0 unlimited leads, Direct Chat enabled)
- **Tier 3 Expiring Plan (3 days left)**: `marcus.vance@stackbridge.io` (triggers renewal reminder in Admin billing cycle)
- **Tier 3 Expired Plan**: `david.okafor@stackbridge.io` (triggers non-deactivating downgrade to Tier 1 Free in Admin billing cycle)
- **Tier 1 Free Member**: `vikram.joshi@stackbridge.io` (Direct Chat locked, $25 lead unlock fee, active in 30-day Homepage Showcase)
