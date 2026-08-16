# PlugMe CV Pipeline Debug Log — 2026-08-16

## Issue
candidate_profiles has an empty row (summary: null, skills: [], experience: [], education: [], certifications: [])
for user_id: 7c20fb4a-0fa8-4301-bdfc-9c093ddcb3e9

## Findings so far
1. master_cvs table columns confirmed: id, user_id, file_path, file_name, file_type, raw_text, is_parsed, created_at, updated_at
   (NOTE: no parsed_at column exists)
2. Query for that user_id in master_cvs returned NO ROWS
3. Query for ANY rows in master_cvs (last 10, all users) also returned NO ROWS
   -> master_cvs is completely empty. No CV has ever been successfully saved.
4. RLS is enabled on master_cvs (relrowsecurity = true)
5. Policy on master_cvs:
   - name: "Users access own master CV record"
   - cmd: ALL
   - qual / with_check: auth.uid() = user_id
6. Reviewed app/api/cv/upload/route.ts and lib/cv/upload.ts
   - Code looks correct: uses createAuthServerClient(), checks auth.getUser(),
     extracts text, uploads to storage, upserts into master_cvs with proper error handling on every step
   - Every failure path returns success:false with a real error message (nothing silently swallowed)

## Next step (in progress)
Need to check the actual JSON response from POST /api/cv/upload via browser DevTools Network tab,
to see which branch is executing:
  - success:false, "Authentication required." -> session not reaching server
  - success:false, "Failed to save CV record metadata." -> DB error (possibly missing unique constraint on user_id for the upsert onConflict)
  - success:true -> would mean the row should exist, contradicting what we see (points to wrong Supabase project/env, or RLS blocking read not write)

## Also still to check
- Unique constraint on master_cvs.user_id (required for upsert onConflict: 'user_id' to work)
  query: select conname, contype, pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.master_cvs'::regclass;
- Contents of lib/auth/supabase-server.ts (createAuthServerClient implementation)
