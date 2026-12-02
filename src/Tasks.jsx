
import { useEffect, useState } from "react";
import "./Tasks.css";

const API = "http://localhost:3001/api";

const emptyForm = {
  project_id: "",
  event_id: "",
  task_name: "",
  description: "",
  priority: "medium",
  status: "todo",
  start_date: "",
  due_date: "",
  assignee_id: ""
};

function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState(emptyForm);
  const [events, setEvents] = useState([]);
  const [filter, setFilter] = useState("all");

  const [editingTask, setEditingTask] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [editEvents, setEditEvents] = useState([]);
  const [saving, setSaving] = useState(false);

  async function loadProjects() {
    const response = await fetch(`${API}/projects`);
    if (!response.ok) throw new Error("Unable to load projects.");

    const data = await response.json();
    setProjects(Array.isArray(data) ? data : data.projects || []);
  }

  async function loadTeamMembers() {
  const response = await fetch(`${API}/team-members`);

  if (!response.ok) {
    throw new Error("Unable to load team members.");
  }

  const data = await response.json();
  const members = data.members || [];

  setTeamMembers(members);

  const owner = members.find(member => member.is_owner === 1);

  if (owner) {
    setForm(previous => ({
      ...previous,
      assignee_id: previous.assignee_id || String(owner.id)
    }));
  }
}

  async function loadTasks() {
    try {
      setLoading(true);
      const response = await fetch(`${API}/tasks`);

      if (!response.ok) throw new Error("Unable to load tasks.");

      const data = await response.json();
      setTasks(Array.isArray(data) ? data : data.tasks || []);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

useEffect(() => {
  loadProjects().catch(err => setError(err.message));
  loadTasks();
  loadTeamMembers().catch(err => setError(err.message));
}, []);

  useEffect(() => {
    async function loadProjectEvents() {
      if (!form.project_id) {
        setEvents([]);
        return;
      }

      const response = await fetch(`${API}/projects/${form.project_id}`);
      const data = await response.json();
      setEvents(data.project?.events || data.events || []);
    }

    loadProjectEvents().catch(err => console.error(err));
  }, [form.project_id]);

  useEffect(() => {
    async function loadEditEvents() {
      if (!editForm.project_id) {
        setEditEvents([]);
        return;
      }

      const response = await fetch(`${API}/projects/${editForm.project_id}`);
      const data = await response.json();
      setEditEvents(data.project?.events || data.events || []);
    }

    loadEditEvents().catch(err => console.error(err));
  }, [editForm.project_id]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value,
      ...(name === "project_id" ? { event_id: "" } : {})
    }));
  }

  function updateEditField(event) {
    const { name, value } = event.target;

    setEditForm(previous => ({
      ...previous,
      [name]: value,
      ...(name === "project_id" ? { event_id: "" } : {})
    }));
  }
     async function createTask(event) {
  event.preventDefault();

  try {
    const response = await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        project_id: Number(form.project_id),
        event_id: form.event_id ? Number(form.event_id) : null,
        start_date: form.start_date || null,
        due_date: form.due_date || null,
        assignee_id: Number(form.assignee_id)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Task creation failed.");
    }

    const owner = teamMembers.find(
      member => member.is_owner === 1
    );

    setForm({
      ...emptyForm,
      assignee_id: owner ? String(owner.id) : ""
    });

    await loadTasks();

    alert("Task created successfully!");

  } catch (err) {
    alert(err.message);
  }
}

  function openEdit(task) {
    setEditingTask(task);

    setEditForm({
      project_id: String(task.project_id),
      event_id: task.event_id ? String(task.event_id) : "",
      task_name: task.task_name || "",
      description: task.description || "",
      priority: task.priority || "medium",
      status: task.status || "todo",
      start_date: task.start_date || "",
      due_date: task.due_date || "",
      assignee_id: String(task.assignee_id || ""),
    });
  }

  function closeEdit() {
    setEditingTask(null);
    setEditForm(emptyForm);
    setEditEvents([]);
  }

  async function saveEdit(event) {
    event.preventDefault();

    if (!editingTask) return;

    try {
      setSaving(true);

      const response = await fetch(`${API}/tasks/${editingTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...editForm,
          project_id: Number(editForm.project_id),
          assignee_id: Number(editForm.assignee_id),
          event_id: editForm.event_id
            ? Number(editForm.event_id)
            : null,
          start_date: editForm.start_date || null,
          due_date: editForm.due_date || null
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update task.");
      }

      closeEdit();
      await loadTasks();
      alert("Task updated successfully!");
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(taskId, status) {
    try {
      const response = await fetch(`${API}/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });

      if (!response.ok) throw new Error("Unable to update task.");

      await loadTasks();
    } catch (err) {
      alert(err.message);
    }
  }

  async function deleteTask(taskId) {
    if (!window.confirm("Delete this task?")) return;

    try {
      const response = await fetch(`${API}/tasks/${taskId}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("Unable to delete task.");

      await loadTasks();
    } catch (err) {
      alert(err.message);
    }
  }

  const filteredTasks = tasks.filter(task =>
    filter === "all" || task.status === filter
  );

  if (loading) return <p className="tasks-message">Loading tasks...</p>;

  return (
    <div className="tasks-page">
      <div className="tasks-header">
        <div>
          <h1>Task Management</h1>
          <p>Organize photography work and deadlines.</p>
        </div>
        <span className="task-count">{tasks.length} Tasks</span>
      </div>

      {error && <p className="tasks-error">{error}</p>}

      <form className="task-form" onSubmit={createTask}>
        <h2>Create New Task</h2>

        <div className="task-form-grid">
          <label>
            Task Name *
            <input name="task_name" value={form.task_name}
              onChange={updateField} required />
          </label>

          <label>
            Project *
            <select name="project_id" value={form.project_id}
              onChange={updateField} required>
              <option value="">Select project</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>
                  {project.project_name}
                </option>
              ))}
            </select>
          </label>

       <label>
  Assign To
  <select
    name="assignee_id"
    value={form.assignee_id}
    onChange={updateField}
    required
  >
    {teamMembers.map(member => (
      <option key={member.id} value={member.id}>
        {member.name} ({member.role})
      </option>
    ))}
  </select>
</label>


          <label>
            Wedding Event
            <select name="event_id" value={form.event_id}
              onChange={updateField} disabled={!form.project_id}>
              <option value="">General project task</option>
              {events.map(event => (
                <option key={event.id} value={event.id}>
                  {event.event_name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select name="priority" value={form.priority}
              onChange={updateField}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label>
            Status
            <select name="status" value={form.status}
              onChange={updateField}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </label>

          <label>
            Start Date
            <input type="date" name="start_date"
              value={form.start_date} onChange={updateField} />
          </label>

          <label>
            Due Date
            <input type="date" name="due_date"
              value={form.due_date} onChange={updateField} />
          </label>
        </div>

        <label className="task-description">
          Description
          <textarea name="description" value={form.description}
            onChange={updateField} placeholder="Add task details..." />
        </label>

        <button className="task-submit" type="submit">
          + Create Task
        </button>
      </form>

      <div className="task-list-header">
        <h2>All Tasks</h2>
        <select value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="all">All Tasks</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      <div className="task-list">
        {filteredTasks.length === 0 ? (
          <p className="tasks-message">No tasks found.</p>
        ) : (
          filteredTasks.map(task => (
            <div className="task-card" key={task.id}>
              <div className="task-card-info">
                <h3>{task.task_name}</h3>
                <p>{task.project_name}</p>
                <p className="task-assignee">
  Assigned to: <strong>{task.assignee_name || "Unassigned"}</strong>
  {task.assignee_role && ` · ${task.assignee_role}`}
</p>
                <p>{task.event_name || "General project task"}</p>
                <p>Due: {task.due_date || "Not set"}</p>
              </div>

              <span className={`task-priority ${task.priority}`}>
                {task.priority}
              </span>

              <select value={task.status}
                onChange={event => updateStatus(task.id, event.target.value)}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>

              <button className="task-edit"
                onClick={() => openEdit(task)}>
                Edit
              </button>

              <button className="task-delete"
                onClick={() => deleteTask(task.id)}>
                Delete
              </button>
            </div>
          ))
        )}
      </div>

      {editingTask && (
        <div className="task-modal-backdrop" onClick={closeEdit}>
          <div className="task-modal" onClick={event => event.stopPropagation()}>
            <div className="task-modal-header">
              <h2>Edit Task</h2>
              <button type="button" onClick={closeEdit}>×</button>
            </div>

            <form onSubmit={saveEdit}>
              <div className="task-form-grid">
                <label>
                  Task Name *
                  <input name="task_name" value={editForm.task_name}
                    onChange={updateEditField} required />
                </label>

                <label>
                  Project *
                  <select name="project_id" value={editForm.project_id}
                    onChange={updateEditField} required>
                    <option value="">Select project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.project_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Wedding Event
                  <select name="event_id" value={editForm.event_id}
                    onChange={updateEditField} disabled={!editForm.project_id}>
                    <option value="">General project task</option>
                    {editEvents.map(event => (
                      <option key={event.id} value={event.id}>
                        {event.event_name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Priority
                  <select name="priority" value={editForm.priority}
                    onChange={updateEditField}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>

                <label>
                  Status
                  <select name="status" value={editForm.status}
                    onChange={updateEditField}>
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>

                <label>
                  Start Date
                  <input type="date" name="start_date"
                    value={editForm.start_date} onChange={updateEditField} />
                </label>

                <label>
                  Due Date
                  <input type="date" name="due_date"
                    value={editForm.due_date} onChange={updateEditField} />
                </label>
              </div>

              <label className="task-description">
                Description
                <textarea name="description" value={editForm.description}
                  onChange={updateEditField} />
              </label>

              <div className="task-modal-actions">
                <button type="button" className="task-cancel"
                  onClick={closeEdit}>
                  Cancel
                </button>
                <button type="submit" className="task-submit"
                  disabled={saving}>
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Tasks;
