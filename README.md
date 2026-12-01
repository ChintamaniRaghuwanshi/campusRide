# Campus Commuter & Carpool Matcher

A production-oriented on-demand ride-sharing board for college students, built with React, Netlify Functions, Supabase Postgres, SMTP email, and signed JWT cookies.

## Stack

- React 18 + Vite + React Router
- Netlify Functions (ES modules)
- Supabase Postgres and Storage
- Nodemailer SMTP
- JSON Web Tokens and httpOnly cookies
- React Hot Toast and Lucide icons

## Full setup

### 1. Create Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the complete contents of `supabase/schema.sql`, and run it.
3. In Supabase, open **Storage** and confirm that the `avatars` public bucket exists.
4. Copy the project URL and keys:
   - **Settings -> API -> Project URL**
   - **service_role key** for server functions
   - **anon public key** for optional browser configuration

Keep the service-role key only in server environment variables. It must never start with `VITE_`.

### 2. Configure SMTP

For Brevo, Gmail, or another provider, create SMTP credentials and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and `SMTP_PASS`. Set `EMAIL_FROM` to a verified sender.

Gmail users should generate an App Password. Do not use a normal account password.

### 3. Configure environment variables

Copy `.env.example` to `.env`, then fill every value:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Set `ALLOWED_EMAIL_DOMAINS` to domains allowed by your college, for example `college.edu.in,student.college.edu.in`.
Set `ADMIN_EMAILS` to a comma-separated list of exact admin account email addresses, for example `admin@college.edu.in,staff@college.edu.in`. Admin access is checked by the Netlify Functions against the signed-in user's email.

Generate a strong JWT secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 4. Install and run locally

This project requires Netlify CLI so frontend and `/api` functions run together:

```bash
npm install
npm run netlify:dev
```

Open `http://localhost:8888`.

When SMTP variables are missing, development mode prints a 6-digit OTP in the terminal. The OTP is never logged in production.

### 5. Push to GitHub

```bash
git init
git add .
git commit -m "Create Campus Ride app"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```

### 6. Deploy to Netlify

1. Import the GitHub repository in Netlify.
2. Netlify reads `netlify.toml` for build, publish, functions, and redirects.
3. Under **Site configuration -> Environment variables**, add every value in `.env.example`.
4. Set `SITE_URL` to the deployed Netlify URL and `NODE_ENV=production`.
5. Redeploy.

The JWT cookie is Secure and SameSite=Lax. HTTPS is required in production.

## Real-time choice

The app uses polling every 9 seconds and refreshes on browser window focus. No Supabase browser client or Realtime public table is required. This keeps ride and notification data behind authenticated Netlify Functions and avoids exposing phone numbers.

## Testing checklist

### Registration

- [ ] Public domains such as Gmail are rejected.
- [ ] An allowed college email receives a real OTP.
- [ ] Development OTP appears in the terminal when SMTP is not configured.
- [ ] Resend waits 30 seconds.
- [ ] Three OTP requests within 10 minutes are rejected.
- [ ] Five wrong attempts lock the code.
- [ ] Profile setup accepts a JPG, PNG, or WebP under 2 MB.
- [ ] Refresh restores the login session.
- [ ] Logout clears the cookie.

### Posting

- [ ] Ride departure cannot be in the past.
- [ ] Direction, hub, mode, capacity, and gender preference publish successfully.
- [ ] The feed card appears immediately and WhatsApp share opens.

### Matching

- [ ] URL filters remain in the query string.
- [ ] Full rides are hidden by the filter.
- [ ] Other-gender users cannot see or join same-gender rides.
- [ ] Duplicate, self, expired, and full joins are rejected.
- [ ] Creator receives a join notification.

### Approval

- [ ] Accept and decline update the ride/request.
- [ ] Seats increase atomically and the ride becomes FULL.
- [ ] Cancelling an accepted request frees a seat.
- [ ] Phone and WhatsApp details are only visible to the creator and accepted members.
- [ ] Creator cancellation notifies affected users.

### Completion

- [ ] Start and complete actions update ride state.
- [ ] Rides expire 30 minutes after departure.
- [ ] Scheduled expiration runs every 15 minutes.
- [ ] Profile impact cards update after completed rides.

## Troubleshooting

### OTP email does not arrive

- Confirm SMTP credentials and port.
- Verify the sender in Brevo/Gmail.
- Check Spam/Junk.
- Development mode requires SMTP variables to be fully present and has no SMTP fallback otherwise.

### I receive 401 responses

- Run the app through `netlify dev`, not `vite` alone.
- Confirm `JWT_SECRET` and the Supabase variables are present.
- Clear site cookies and verify again.
- In Netlify, use HTTPS; Secure cookies will not work on plain HTTP.

### CORS or `/api` errors

- Use `/api/function-name` and keep `netlify.toml` redirects intact.
- Check the Netlify Functions log in the deployment dashboard.

### Build failures

```bash
npm install
npm run build
```

Read the first error first. Most dependency and module errors are resolved by running `npm install` again from the project root.
