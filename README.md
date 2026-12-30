# cvthis

Finds remote jobs every morning, scores how well each one fits your CV with AI, and writes a tailored CV when you ask for one.

It never applies to jobs for you.

## What it does

1. **Upload your CV** as a PDF. The app reads the text, keeps your contact details apart, and fills in your skills. You check and correct everything before saving.
2. **Every day at 7:00** it fetches new remote jobs from [Jobicy](https://jobicy.com) and [Himalayas](https://himalayas.app), keeps the ones that mention at least one of your skills, and asks the AI to score each from 1 to 10, with a short reason and what's missing.
3. **Click "Tailor CV"** on a job to get a PDF of your own CV, reordered and reworded for that job.

## Architecture

```mermaid
flowchart LR
  user([Browser<br/>React])
  auth[Supabase Auth<br/>Google login]
  api[API Gateway<br/>HTTP API, request limit]
  fns[5 Lambdas<br/>jobs, upload, parse, save, tailor]
  cron[EventBridge Scheduler<br/>daily at 7:00]
  daily[Lambda<br/>daily job]
  s3[(S3<br/>CVs)]
  db[(Postgres<br/>Supabase)]
  ai[OpenAI]
  boards[Jobicy, Himalayas]
  alarm[CloudWatch alarm]
  mail[SNS email]

  user -->|log in| auth
  user -->|requests with JWT| api
  api --> fns
  user -->|PDF, presigned upload| s3
  fns --> s3
  fns --> db
  fns -->|tailor| ai
  cron --> daily
  daily -->|fetch| boards
  daily --> db
  daily -->|score| ai
  daily -.->|errors| alarm
  alarm --> mail
```

Everything on AWS is defined with CDK in one stack: [`infra/lib/job-agent-stack.ts`](infra/lib/job-agent-stack.ts). Secrets are in Parameter Store.

**Stack:** TypeScript everywhere · Node.js on AWS Lambda · API Gateway · S3 · EventBridge Scheduler · CloudWatch · SNS · AWS CDK · Postgres with Drizzle · Zod · React, Vite, TanStack Query, Tailwind · OpenAI with structured output

## Decisions worth a look

- **A free filter before the paid AI.** Only jobs that mention one of the user's skills get scored. There are daily limits per user: 40 scores and 10 tailored CVs.
- **AI output is checked by code.** The prompt allows only facts from the CV. After the answer comes back, skills and employers that aren't in the original are removed from the skills and experience sections, and the user sees what was removed ([`check-tailored.ts`](backend/src/ai/check-tailored.ts)). Free text, like the summary, isn't checked, so read it before you send it.
- **Contact details aren't sent to the AI.** Name, email, phone and links are split off when the CV is parsed and added back when the PDF is made. Emails, links and phone numbers left in the text are masked before sending ([`redact.ts`](backend/src/ai/redact.ts)).
- **Uploads go straight to S3** with a short-lived presigned form that fixes the file's path, type and maximum size.
- **Every request is checked.** Each handler verifies the login (JWT), and every query on user data is limited to that user's ID.
- **One bad job doesn't stop the run.** Outside data is validated with Zod. A job that can't be read is skipped and logged with a reason code. If the whole run crashes, an alarm sends an email.
- **Fetching twice is safe.** A job is stored once per source and source ID, so running the job again adds no duplicates.
- **One small interface per job source.** A new job board is one file that says how to fetch and convert; paging, filtering and validation are shared ([`sources/`](backend/src/sources)).

## Project layout

| Folder | What's in it |
|---|---|
| `backend/` | API handlers, daily job, matching, AI, PDF reading and writing, database migrations, tests |
| `frontend/` | React app |
| `infra/` | AWS CDK stack |

## Run it locally

You need Node.js 22+, a Supabase project with Google login, and an S3 bucket (or a local S3 emulator).

```bash
# backend
cd backend
npm install
cp .env.example .env      # fill in the values; AI_PROVIDER=fake needs no real AI calls
npm run db:migrate
npm run fetch:jobs        # fetch, filter and score once
npm run api               # http://localhost:4000

# frontend, in another terminal
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

Checks: `npm run typecheck` in `backend/` and `frontend/`, and `npm test` in `backend/`. The tests use saved sample data and need no network.

## Deploy to AWS

1. Put the two secrets in Parameter Store as `SecureString`: `/job-agent/database-url` and `/job-agent/openai-api-key`.
2. Set your own Supabase URL in `infra/config/config.ts`.
3. Install and deploy:

```bash
cd backend && npm install
cd ../infra && npm install
npx cdk bootstrap         # once per account and region
npx cdk deploy --parameters AlarmEmail=you@example.com
```

`npx cdk destroy` removes the stack, including the uploaded CVs.

## Known limits

- Tailoring runs inside one API request, so it has to finish in 29 seconds. It usually takes about 20. The next step would be a queue with a status the page can poll.
- The daily job scores users one after another within 5 minutes. That's fine for a few users, not for many.
- The front end isn't hosted, it runs locally against the AWS API.
