import { useEffect, useState } from "react";
 // make sure your client is exported from here
import { supabase } from "../../supabaseClient";


export default function TodayTasks() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchTasks() {
    setLoading(true);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .gte("due_at", startOfDay.toISOString())
      .lte("due_at", endOfDay.toISOString())
      .neq("status", "completed")
      .order("due_at", { ascending: true });

    if (!error && data) setTasks(data);
    setLoading(false);
  }

  async function markCompleted(taskId: string) {
    await supabase
      .from("tasks")
      .update({ status: "completed" })
      .eq("id", taskId);

    fetchTasks(); // refresh list
  }

  useEffect(() => {
    fetchTasks();
  }, []);

  if (loading) return <p>Loading...</p>;

  if (tasks.length === 0) return <p>No tasks due today</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h1>Tasks due today</h1>

      {tasks.map((task) => (
        <div
          key={task.id}
          style={{
            border: "1px solid gray",
            padding: "10px",
            marginBottom: "10px",
          }}
        >
          <p>Type: {task.type}</p>
          <p>Application: {task.application_id}</p>
          <p>Due: {new Date(task.due_at).toLocaleString()}</p>
          <p>Status: {task.status}</p>

          <button onClick={() => markCompleted(task.id)}>
            Mark Complete
          </button>
        </div>
      ))}
    </div>
  );
}
