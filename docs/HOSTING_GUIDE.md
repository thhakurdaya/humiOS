# humiOS Showcase Hosting, Paid Features & Self-Hosting Guide

This guide covers everything you need to publish `docs/index.html`, collect paid contributions for urgent features, and deploy humiOS internally for companies with minimal cost.

---

## 1. Host the Showcase Website (Free)

`docs/index.html` is a zero-build static page ready to deploy as-is.

| Host | Free Tier Highlights | Commercial / Paid Services Allowed? | Best For |
| :--- | :--- | :--- | :--- |
| **Cloudflare Pages** *(Recommended)* | Unlimited bandwidth & requests, global CDN, free SSL, 500 builds/mo | **Yes** | Public showcase + paid services/bounties with zero traffic surprise bills |
| **GitHub Pages** | Free custom domain + SSL, ~100 GB/mo soft limit | **Yes** | Fastest setup straight from this repo's `/docs` folder |
| **Netlify** | Git deploys + forms, credit-based free pool | **Yes** (within credits) | Quick previews if you add a contact form |
| **Vercel** | 100 GB bandwidth, strong DX | **No** (Hobby tier is strictly personal/non-commercial) | Skip unless paying for Pro ($20/user/mo) |

### Fastest Launch (GitHub Pages — 2 minutes)
1. Push your repo to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to `Deploy from a branch`, branch `main`, folder `/docs`.
4. Point your custom domain via DNS if desired (or use Cloudflare Pages pointing at `docs`).

---

## 2. Monetize Urgent Features & Team Implementation

Keep humiOS **MIT open source** (free to clone, fork, self-host, and submit regular community issues/PRs), and route urgent paid work through these platforms:

| Platform | Best For | Typical Fees | Notes |
| :--- | :--- | :--- | :--- |
| **Polar.sh** *(Recommended)* | Paid **urgent feature requests** & backing specific GitHub issues | ~5% + payment processing | Acts as Merchant of Record (handles global VAT/sales tax); users fund a GitHub issue directly |
| **Algora.io** | Automated **GitHub issue bounties** | Transparent bounty/processing fee | Great when external contributors also solve bountied issues |
| **GitHub Sponsors** | Recurring/one-time maintainer donations | **0%** personal / up to ~6% org + card fees | Native button on your GitHub repo; no built-in per-issue bounty workflow |
| **Open Collective** | Multi-maintainer team treasury & corporate invoices | ~5% + fiscal host fee (~5–10%) | Public ledger and legal fiscal hosting if you don't want to form an entity yet |
| **Cal.com + Stripe Payment Links** | **Company implementation & internal hosting** bookings | Stripe card fees only | Let companies book a scoping call and pay a minimal setup retainer directly |

### Suggested Issue Labels in GitHub
- `community-request` — Free backlog, reviewed as time permits.
- `urgent-funded` — Backed on Polar.sh or Algora for immediate sprint delivery.
- `implementation-support` — Private company deployment, Ollama setup, or custom payroll integration.

---

## 3. Low-Cost Internal Self-Hosting (Full humiOS Stack + Local Ollama)

When helping a company host humiOS privately on their own infrastructure:

- **Recommended Control Panel:** **Coolify** (free, open-source self-hosted PaaS managing Docker, Let's Encrypt SSL, and reverse proxy).
- **Recommended Minimal VPS:** **8 GB RAM / 3–4 vCPU** (add 2–4 GB Linux swap so builds never OOM).
  - **Hetzner Cloud** (e.g. CPX32 / CAX21, 8 GB RAM): roughly **€10–€15/month** — best minimal cost.
  - **DigitalOcean** (4 vCPU / 8 GB RAM Droplet): starts around **$48/month**.
- **Stack Layout on One Server:**
  1. Deploy **Ollama** via Coolify's one-click service catalog (use smaller models like `llama3:8b`, `mistral`, or `phi3:mini` for CPU servers).
  2. Deploy the **humiOS Node.js/Express** app on the internal `coolify` Docker network pointing `OLLAMA_BASE_URL=http://ollama:11434` so Ollama stays private inside the server.
  3. Connect Firebase Firestore (free Spark tier to start) or swap in the client's own database backend during implementation.

---

## 4. Before Publishing Checklist

In `docs/index.html`, replace these 3 placeholders with your live links:
1. `https://github.com/YOUR_ORG/humios` → your real GitHub repository URL
2. `https://polar.sh/YOUR_ORG` → your Polar.sh / Algora bounty board URL
3. `mailto:team@yourcompany.com` → your team email or Cal.com booking link
