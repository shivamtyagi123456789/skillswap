# SkillSwap

Peer-to-peer skill exchange for students — teach what you know, learn what you don't.

## 🌐 Live Demo

**[skillswap-7996.onrender.com](https://skillswap-7996.onrender.com)**

> Sign-in works with an institutional email address (e.g. `student@mitsgwl.ac.in`) — a real 6-digit OTP is emailed to you.

## 🎯 Problem

Students have skills they can teach, but struggle to find people who can teach them what they want to learn.

## 💡 Solution

SkillSwap connects students based on what they can teach and what they want to learn, and lets them propose swaps and chat — all backed by a real database, not demo data.

## ✨ Features

- **Secure email OTP login** — random 6-digit codes, hashed at rest, 5-minute expiry, attempt and resend limits
- **Real accounts & sessions** — user profiles stored in PostgreSQL, JWT sessions (7 days)
- **Peer directory** — browse students by the skills they offer and want
- **Swap requests** — send, accept and track skill-exchange requests
- **Chat** — message peers you are swapping with (persisted in the database)
- **AI assistance** — AI-assisted matching and content help

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **Backend:** Express (Node.js), served together with the built frontend
- **Database:** PostgreSQL (Neon)
- **Auth:** Email OTP via Brevo HTTPS API, JWT sessions
- **Hosting:** Render

## 🚀 Run Locally

```bash
npm install
npm run dev        # development
npm run build      # production build
npm start          # run the production server
```

## 🔐 Environment Variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon). If unset, the server falls back to in-memory storage. |
| `BREVO_API_KEY` | Brevo API key used to send OTP emails over HTTPS. |
| `OTP_EMAIL_USER` | Sender email address for OTP emails. |
| `OTP_EMAIL_APP_PASSWORD` | Optional Gmail App Password fallback for SMTP sending. |
| `AUTH_SECRET` | Secret used to sign JWT session tokens. |
| `GEMINI_API_KEY` | Optional — enables full AI features; without it a basic fallback runs. |

## 📄 License

Built by Shivam Tyagi (MITS Gwalior) as a student project.
