# JSPrep Pro — JavaScript Interview Prep SaaS

A full-stack Next.js SaaS app for JS interview preparation with Firebase Auth, Firestore progress tracking, and Razorpay subscription payments.

## Tech Stack
- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Auth**: Firebase Authentication (Google and email/password)
- **Database**: Firestore (per-user progress, bookmarks, quiz scores, streaks)
- **Payments**: Razorpay (subscription, ₹99/month)
- **Deployment**: Vercel (recommended)

## Features

| Feature | Free | Pro |
|---------|------|-----|
| View all 21 questions | ✅ | ✅ |
| Track up to 5 mastered | ✅ | ✅ |
| Unlimited mastery tracking | ❌ | ✅ |
| Bookmarks | ❌ | ✅ |
| Quiz / Flashcard mode | ❌ | ✅ |
| Progress analytics | ❌ | ✅ |
| Daily streak tracking | ❌ | ✅ |

---

## Setup Guide

### Step 1: Firebase Setup

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project (e.g. "jsprep-pro")
3. Go to **Build > Authentication > Get started**
   - Enable **Google** and **Email/Password** as sign-in providers
   - Add your domain to authorized domains when deploying
4. Go to **Build > Firestore Database > Create database**
   - Start in **test mode** (update rules before going live)
5. Go to **Project Settings > Your apps > Add app (Web)**
   - Register app, copy the config values

### Step 2: Razorpay Setup

1. Sign up at [razorpay.com](https://razorpay.com) (free)
2. Go to **Settings > API Keys**
3. Generate a key pair (use Test mode for development)
4. Copy the **Key ID** and **Key Secret**

### Step 3: Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your values:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...

NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```

### Step 4: Install & Run

```bash
nvm use
corepack enable
yarn install --immutable
yarn dev
```

Use the Node 22 version in `.nvmrc` for development and production builds.
Run `yarn build` with network access to Firestore. The build uses the system
certificate store alongside Node's bundled roots. One-time catalog queries use
Firestore Lite over HTTPS. A build requires published content in the configured
project, including JavaScript and React polyfills.

To verify the output locally, run `NODE_USE_SYSTEM_CA=1 yarn start` and then
`yarn check:search http://localhost:3000` in another terminal.

Open [http://localhost:3000](http://localhost:3000)

---

## Firestore Security Rules

Replace test mode rules with these before going live:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

---

## Deploy to Vercel

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) → Import your repo
3. Add all environment variables in Vercel dashboard
4. Deploy! Your app will be live at `your-app.vercel.app`

### Post-deploy:
- Add your Vercel domain to Firebase **Authorized Domains**
- Set up **Razorpay Webhook** pointing to `https://your-domain.com/api/razorpay/webhook`

---

## Razorpay Webhook (Production)

In your Razorpay Dashboard → Webhooks → Add Webhook:
- URL: `https://your-domain.com/api/razorpay/webhook`
- Events: `payment.captured`
- Secret: same as `RAZORPAY_KEY_SECRET`

For production, use **Firebase Admin SDK** in the webhook to update Firestore server-side.

---

## Project Structure

```
src/
├── styles/
│   ├── tokens.ts          ← All design tokens (colors, breakpoints, radii)
│   └── shared.ts          ← Reusable atoms used across pages
│
├── app/
│   ├── page.tsx + page.styles.ts       ← Homepage
│   ├── auth/page.tsx + styles.ts
│   ├── dashboard/page.tsx + styles.ts
│   ├── quiz/page.tsx + styles.ts
│   ├── analytics/page.tsx + styles.ts
│   ├── output-quiz/page.tsx + styles.ts
│   ├── debug-lab/page.tsx + styles.ts
│   ├── mock-interview/page.tsx + styles.ts
│   ├── study-plan/page.tsx + styles.ts
│   └── cheatsheet/page.tsx + styles.ts
│
└── components/
    ├── layout/Navbar.tsx + Navbar.styles.ts
    └── ui/
        ├── PaywallBanner.tsx + styles.ts
        ├── AIChat.tsx + styles.ts
        └── AnswerEvaluator.tsx + styles.ts
```

---

## Adding More Questions

Edit `src/data/questions.ts` and add objects to the `questions` array. The UI is fully dynamic — categories, filters, and progress tracking update automatically.

---

## License

MIT — build your own interview prep SaaS!
# jsprep-pro
