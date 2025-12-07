# Learnlynk Assessment

This repo contains my implementation of the Learnlynk technical test.

## Backend

- `backend/schema.sql` – tables: `leads`, `applications`, `tasks` with UUID PKs, tenant_id, created_at, updated_at, FK relations, constraints and indexes.
- `backend/rls_policies.sql` – RLS on `leads` so:
  - admins (role in JWT) can read all leads for their tenant
  - counselors can read leads they own OR leads assigned to one of their teams
  - counselors/admins can insert leads for their tenant
- `backend/edge-functions/create-task/index.ts` – Supabase Edge Function:
  - `POST /create-task`
  - validates `task_type` ∈ {call, email, review}
  - validates `due_at` is a future timestamp
  - checks `applications` row exists, uses its `tenant_id`
  - inserts into `tasks` and returns `{ success: true, task_id }`

## Frontend

- Next.js page: `frontend/pages/dashboard/today.tsx`
  - Uses Supabase client from `frontend/supabaseClient.ts`
  - Fetches tasks due today where `status != 'completed'`
  - Shows type, application_id, due_at, status
  - "Mark Complete" button updates `status` to `completed` and refetches

---

<img width="1909" height="1078" alt="Screenshot 2025-12-08 010308" src="https://github.com/user-attachments/assets/153c17f1-4bba-4f93-ae0e-1ac45a056916" />

<img width="1918" height="1079" alt="Screenshot 2025-12-08 001449" src="https://github.com/user-attachments/assets/c4634dd6-e759-4006-8460-42fae32da930" />

## Stripe Answer

To implement Stripe checkout for an application fee, I would create a table called `payment_requests` with fields: `id`, `application_id`, `amount`, `status`, `checkout_session_id`, and timestamps. When the user decides to pay, I would insert a row with `status = 'pending'`. Immediately after inserting, I would call Stripe’s Checkout Session API on the backend, passing the amount and `application_id` in `metadata`. Stripe returns a `session.id`, which I would store in `payment_requests.checkout_session_id`, then redirect the user to the hosted Checkout URL.

When Stripe payment succeeds, a `checkout.session.completed` webhook event will fire. Inside the webhook handler, I verify the event signature, read the session’s metadata, find the matching `payment_requests` row, and update its status to `paid`. I then update the related `applications` row (for example `status = 'paid'` and maybe add a timeline entry). This flow keeps Stripe and my database in sync, and all updates happen securely on the server.
