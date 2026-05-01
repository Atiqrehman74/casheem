# Casheem — Netlify Deployment Guide

This is the Netlify-ready version of Casheem. Follow these steps in order — total time about 15 minutes if you go fast.

---

## What's different from local version

- **Postgres instead of SQLite** (Netlify functions can't write to disk)
- **`netlify.toml`** with the Next.js plugin configured
- **Prisma binary target** for Netlify's RHEL-based runtime
- **Build script** runs `prisma migrate deploy` before `next build`

---

## Step 1 · Create a free Postgres database (Neon)

Netlify doesn't host databases. We'll use **Neon** — free, serverless Postgres, takes 60 seconds.

1. Go to **[neon.tech](https://neon.tech)** and sign up with GitHub
2. Click **Create Project** — name it `casheem`, leave region default
3. On the project dashboard, click **Connection string** in the sidebar
4. Copy the **Pooled connection** URL (it has `-pooler` in it). It looks like:
   ```
   postgresql://user:password@ep-name-pooler.region.aws.neon.tech/dbname?sslmode=require
   ```
5. **Save this** — you'll need it in Step 4

---

## Step 2 · Get a WalletConnect Project ID

The wallet connect button needs a free WalletConnect Project ID.

1. Go to **[cloud.walletconnect.com](https://cloud.walletconnect.com)** and sign up
2. Click **Create Project**, name it `casheem`
3. Copy the **Project ID** (looks like `abc123def456...`)
4. **Save this** — you'll need it in Step 4

---

## Step 3 · Push the code to GitHub

Netlify deploys from a Git repo, so the code needs to be on GitHub first.

```bash
cd casheem-netlify
git init
git add .
git commit -m "Initial commit"
```

Then on GitHub:

1. Create a new **private** repository called `casheem` (don't add a README)
2. Follow the "push existing repository" instructions GitHub shows you, e.g.:
   ```bash
   git remote add origin git@github.com:YOUR_USERNAME/casheem.git
   git branch -M main
   git push -u origin main
   ```

---

## Step 4 · Deploy to Netlify

1. Go to your team page: **https://app.netlify.com/teams/atiqrehman74/projects**
2. Click **Add new project** → **Import an existing project**
3. Choose **GitHub**, authorize Netlify, select the `casheem` repo
4. Configuration page should auto-detect:
   - **Build command:** `npm run build`
   - **Publish directory:** `.next`
   - If not, type these in manually
5. Click **Add environment variables** and add these one at a time:

| Key | Value |
|---|---|
| `DATABASE_URL` | Your Neon pooled connection string from Step 1 |
| `JWT_SECRET` | Run `openssl rand -base64 32` and paste the output |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Your WalletConnect ID from Step 2 |
| `CONTACT_EMAIL` | `info@casheem.com` |

   Optional (skip if you don't want the contact form to actually send email — it'll just log instead):
| Key | Value |
|---|---|
| `SMTP_HOST` | `smtp.resend.com` (or your provider) |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | `resend` |
| `SMTP_PASSWORD` | Your Resend API key |
| `SMTP_FROM` | `noreply@yourdomain.com` |

6. Click **Deploy** and watch the build log

---

## Step 5 · Seed the database (one-time)

Once the deploy succeeds, your site is live but the database is empty. Run the seed locally — it connects to your Neon Postgres and adds the demo user and sample markets.

```bash
# Make sure DATABASE_URL is in your local .env first
cp .env.example .env
# Edit .env, paste the same DATABASE_URL you used on Netlify

npm install
npm run db:seed
```

This creates:
- Demo user: `demo@casheem.com` / `demo1234` (with $1,000 balance)
- 6 sample prediction markets

Visit your Netlify URL and log in.

---

## Common build errors and how to fix them

If the build fails on Netlify, check the build log. Here are the errors I expect you might hit:

### Error: `Can't reach database server`
Your `DATABASE_URL` is wrong or Neon project is paused. Re-copy the **pooled** connection string and update the env var in Netlify → Site settings → Environment variables. Then trigger a redeploy (Deploys → Trigger deploy).

### Error: `Migration failed: relation already exists`
The database already has tables from a previous attempt. Either drop the database (Neon → Settings → Delete project, then recreate) or change the build script in `package.json` from `prisma migrate deploy` to `prisma db push --accept-data-loss`.

### Error: `Prisma Client could not locate the Query Engine`
The binary target is missing. Confirm `prisma/schema.prisma` has:
```prisma
binaryTargets = ["native", "rhel-openssl-3.0.x"]
```
Then redeploy.

### Error: `JWT_SECRET is undefined` (runtime, not build)
You forgot to add it to Netlify's environment variables. Site settings → Environment variables → Add variable → redeploy.

### Error: `Module not found: '@netlify/plugin-nextjs'`
The plugin should auto-install. If not, add it manually: `npm install -D @netlify/plugin-nextjs` and push.

### Build succeeds but pages 500
Check Function logs in Netlify → Logs → Functions. 99% of the time it's `DATABASE_URL` pointing at the wrong place or the database not seeded yet (Step 5).

---

## After deploy

Your site is at `https://YOUR-SITE-NAME.netlify.app`. To use a custom domain:

1. Site settings → Domain management → Add custom domain
2. Add the DNS records Netlify shows you (or move your domain's nameservers)
3. SSL is automatic

---

## Honest reminder

This is still a development project running on free-tier infrastructure. It's great for showing off the concept, but a real prediction market platform handling actual money needs everything from the deployment guide PDF: smart contract audit, KYC, proper matching engine on dedicated infrastructure, multi-sig treasury, legal review, etc. Don't take real user funds with this codebase.
