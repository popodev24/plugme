# PlugMe

An AI-powered job search platform for South African job seekers. Upload your CV, get matched to relevant jobs with a compatibility score, and have your CV rewritten for a specific vacancy.

**Live demo:** PASTE-YOUR-VERCEL-LINK-HERE

## What it does
PlugMe reads a candidate's CV with AI, builds a structured profile (skills, qualifications, experience), and matches it against job listings. Candidates see how well they fit each job and can generate a tailored version of their CV for it.

## Features
- CV upload with AI-powered parsing
- Automatic extraction of skills, qualifications and work experience
- Job matching with a compatibility score for each vacancy
- Score explanations that show why a job matched
- AI CV Revamp: rewrites your CV for a specific job and shows the before/after score
- Downloadable PDF of the revamped CV
- Job listings synced from the Adzuna API
- Link to apply on the employer's site
- Authentication with sign-up, login and sign-out

## Tech Stack
- Next.js (App Router), React 19, TypeScript
- Tailwind CSS
- Supabase (PostgreSQL, Auth, Storage, Row Level Security, pgvector)
- Google Gemini (CV parsing, embeddings and CV rewriting)
- Adzuna API (job listings)
- Vercel (hosting)

## How the matching works
1. Gemini turns the CV and each job description into vector embeddings.
2. Similarity between them is stored and compared using pgvector.
3. A scoring function blends semantic similarity with keyword matching, and rescales the raw similarity so irrelevant jobs don't score deceptively high.
4. The AI Revamp is told to reword and reorder real content only, never to invent experience.

## Running locally
1. Clone the repository and run `npm install`
2. Create a `.env.local` file with your Supabase, Gemini and Adzuna keys (see the variable names used in the code)
3. Run `npm run dev` and open http://localhost:3000

## Author
Built by popodev24
