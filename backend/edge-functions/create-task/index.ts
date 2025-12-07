// backend/edge-functions/create-task/index.ts
import { serve } from "std/server";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

serve(async (req: Request) => {
  try {
    if (req.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
    }

    const body = await req.json().catch(() => null);
    if (!body) return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });

    const { application_id, task_type, due_at } = body as { application_id?: string; task_type?: string; due_at?: string; };

    if (!application_id) return new Response(JSON.stringify({ error: "application_id is required" }), { status: 400 });

    const allowedTypes = ["call", "email", "review"];
    if (!task_type || !allowedTypes.includes(task_type)) {
      return new Response(JSON.stringify({ error: `task_type must be one of ${allowedTypes.join(", ")}` }), { status: 400 });
    }

    if (!due_at) return new Response(JSON.stringify({ error: "due_at is required" }), { status: 400 });
    const due = new Date(due_at);
    if (isNaN(due.getTime())) return new Response(JSON.stringify({ error: "due_at invalid" }), { status: 400 });
    if (due <= new Date()) return new Response(JSON.stringify({ error: "due_at must be in the future" }), { status: 400 });

    // fetch application to get tenant_id
    const { data: appData, error: appError } = await supabase
      .from("applications")
      .select("id, tenant_id")
      .eq("id", application_id)
      .limit(1)
      .single();

    if (appError || !appData) {
      return new Response(JSON.stringify({ error: "application not found" }), { status: 400 });
    }

    const insertPayload = {
      application_id,
      tenant_id: appData.tenant_id,
      type: task_type,
      due_at,
      status: "pending",
    };

    const { data: inserted, error: insertError } = await supabase
      .from("tasks")
      .insert(insertPayload)
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      return new Response(JSON.stringify({ error: "Failed to create task" }), { status: 500 });
    }

    return new Response(JSON.stringify({ success: true, task_id: inserted.id }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Internal error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), { status: 500 });
  }
});
