
import express from "express";
import cors from "cors";
import db from "./db.js";
import multer from "multer";
import * as XLSX from "xlsx";
import { groupScheduleRows } from "./scheduleImport.js";

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Excel and CSV file upload configuration
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // Maximum 10 MB
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = [".xlsx", ".xls", ".csv"];
    const extension = file.originalname
      .toLowerCase()
      .slice(file.originalname.lastIndexOf("."));

    if (allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error("Only Excel and CSV files are allowed."));
    }
  }
});

// Validate date format
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

// Validate task fields
const priorities = ["low", "medium", "high"];
const taskStatuses = ["todo", "in_progress", "completed"];

function getProject(id) {
  const project = db.prepare(
    "SELECT * FROM projects WHERE id = ?"
  ).get(id);

  if (!project) return null;

  const events = db.prepare(
    "SELECT * FROM events WHERE project_id = ? ORDER BY event_date"
  ).all(id);

  const deliverables = db.prepare(
    "SELECT * FROM deliverables WHERE project_id = ? ORDER BY id"
  ).all(id);

  return { ...project, events, deliverables };
}

function getTask(id) {
  return db.prepare(`
    SELECT
      tasks.*,
      projects.project_name,
      events.event_name,
      team_members.name AS assignee_name,
      team_members.role AS assignee_role
    FROM tasks
    JOIN projects ON projects.id = tasks.project_id
    LEFT JOIN events ON events.id = tasks.event_id
    LEFT JOIN team_members ON team_members.id = tasks.assignee_id
    WHERE tasks.id = ?
  `).get(id);
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "FrameFlow backend is running!"
  });
});

// Get all projects
// GET projects (active or archived)
app.get("/api/projects", (req, res) => {
  try {
    const showArchived = req.query.archived === "true";
    console.log("ARCHIVE FILTER DEBUG:", {
  query: req.query,
  showArchived
});

    const projects = db.prepare(`
      SELECT * FROM projects
      WHERE archived_at ${showArchived ? "IS NOT NULL" : "IS NULL"}
      ORDER BY created_at DESC
    `).all();

    console.log("PROJECTS SELECTED:", projects);



    const result = projects.map(project => getProject(project.id));

    res.json({
      success: true,
      count: result.length,
      projects: result
    });

  } catch (error) {
    console.error("Fetch projects error:", error);
    res.status(500).json({ error: "Unable to fetch projects." });
  }
});

// Get one project
app.get("/api/projects/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid project ID" });
  }

  const project = getProject(id);

  if (!project) {
    return res.status(404).json({ error: "Project not found" });
  }

  res.json({ success: true, project });
});
// Get photography workflow for a project
app.get("/api/projects/:id/photo-workflow", (req, res) => {
    console.log("PHOTO WORKFLOW ROUTE HIT");
  try {
    const projectId = Number(req.params.id);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({
        success: false,
        error: "Invalid project ID"
      });

    }


    const project = db.prepare(`
      SELECT id FROM projects WHERE id = ?
    `).get(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: "Project not found"
      });
    }

    db.prepare(`
      INSERT OR IGNORE INTO photo_workflow (project_id)
      VALUES (?)
    `).run(projectId);

    const workflow = db.prepare(`
      SELECT * FROM photo_workflow
      WHERE project_id = ?
    `).get(projectId);

    res.json({
      success: true,
      workflow
    });

  } catch (error) {
    console.error("Photo workflow fetch error:", error);

    res.status(500).json({
      success: false,
      error: "Could not retrieve photography workflow."
    });
  }
});
console.log("PHOTO WORKFLOW ROUTE REGISTERED");
// ARCHIVE a project
app.patch("/api/projects/:id/archive", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid project ID." });
  }

  const project = db.prepare(
    "SELECT * FROM projects WHERE id = ?"
  ).get(id);

  if (!project) {
    return res.status(404).json({ error: "Project not found." });
  }

  if (project.archived_at) {
    return res.status(400).json({
      error: "Project is already archived."
    });
  }

  db.prepare(`
    UPDATE projects
    SET archived_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

  res.json({
    success: true,
    message: "Project archived successfully!",
    project: getProject(id)
  });
});


// RESTORE an archived project
app.patch("/api/projects/:id/restore", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid project ID." });
  }

  const project = db.prepare(
    "SELECT * FROM projects WHERE id = ?"
  ).get(id);

  if (!project) {
    return res.status(404).json({ error: "Project not found." });
  }

  if (!project.archived_at) {
    return res.status(400).json({
      error: "Project is not archived."
    });
  }

  db.prepare(`
    UPDATE projects
    SET archived_at = NULL,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(id);

  res.json({
    success: true,
    message: "Project restored successfully!",
    project: getProject(id)
  });
});


// PERMANENTLY DELETE a project
app.delete("/api/projects/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid project ID." });
  }

  if (req.body?.confirmation !== true) {
    return res.status(400).json({
      error: "Explicit confirmation is required."
    });
  }

  const result = db.prepare(
    "DELETE FROM projects WHERE id = ?"
  ).run(id);

  if (result.changes === 0) {
    return res.status(404).json({ error: "Project not found." });
  }

  res.json({
    success: true,
    message: "Project permanently deleted."
  });
});

// Create project with events and deliverables
app.post("/api/projects", (req, res) => {
  try {
    const {
      project_name,
      client_name,
      client_phone = "",
      booking_type,
      start_date,
      delivery_deadline,
      status = "upcoming",
      events,
      deliverables = []
    } = req.body;

    if (
      typeof project_name !== "string" || !project_name.trim() ||
      typeof client_name !== "string" || !client_name.trim()
    ) {
      return res.status(400).json({
        error: "Project name and client name are required."
      });
    }

    if (!["multi_event", "standalone"].includes(booking_type)) {
      return res.status(400).json({
        error: "Invalid booking type."
      });
    }

    if (
      !validDate(start_date) ||
      !validDate(delivery_deadline) ||
      delivery_deadline < start_date
    ) {
      return res.status(400).json({
        error: "Enter valid project dates."
      });
    }

    if (!["upcoming", "active", "completed", "on_hold"].includes(status)) {
      return res.status(400).json({ error: "Invalid project status." });
    }

    if (!Array.isArray(events) || events.length === 0) {
      return res.status(400).json({
        error: "Add at least one wedding event."
      });
    }

    if (!Array.isArray(deliverables)) {
      return res.status(400).json({
        error: "Deliverables must be an array."
      });
    }

    for (const event of events) {
      if (
        typeof event.event_name !== "string" ||
        !event.event_name.trim() ||
        !validDate(event.event_date) ||
        event.event_date < start_date ||
        event.event_date > delivery_deadline ||
        (event.venue !== undefined && typeof event.venue !== "string")
      ) {
        return res.status(400).json({
          error: "Check the event name, date and venue."
        });
      }
    }

    for (const item of deliverables) {
      if (
        !["photos", "albums"].includes(item.kind) ||
        typeof item.name !== "string" ||
        !item.name.trim() ||
        !Number.isInteger(item.target_quantity) ||
        item.target_quantity < 0 ||
        !Number.isInteger(item.completed_quantity ?? 0) ||
        (item.completed_quantity ?? 0) < 0 ||
        (item.completed_quantity ?? 0) > item.target_quantity ||
        (item.due_date != null && !validDate(item.due_date))
      ) {
        return res.status(400).json({
          error: "Check your deliverable details and quantities."
        });
      }
    }

    const createProject = db.transaction(() => {
      const projectResult = db.prepare(`
        INSERT INTO projects (
          project_name, client_name, client_phone,
          booking_type, start_date, delivery_deadline, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        project_name.trim(),
        client_name.trim(),
        client_phone,
        booking_type,
        start_date,
        delivery_deadline,
        status
      );

      const projectId = Number(projectResult.lastInsertRowid);

      const insertEvent = db.prepare(`
        INSERT INTO events (project_id, event_name, event_date, venue)
        VALUES (?, ?, ?, ?)
      `);

      for (const event of events) {
        insertEvent.run(
          projectId,
          event.event_name.trim(),
          event.event_date,
          event.venue || ""
        );
      }

      const insertDeliverable = db.prepare(`
        INSERT INTO deliverables (
          project_id, kind, name,
          target_quantity, completed_quantity, due_date
        ) VALUES (?, ?, ?, ?, ?, ?)
      `);

      for (const item of deliverables) {
        insertDeliverable.run(
          projectId,
          item.kind,
          item.name.trim(),
          item.target_quantity,
          item.completed_quantity ?? 0,
          item.due_date ?? null
        );
      }

      return projectId;
    });

    const projectId = createProject();

    res.status(201).json({
      success: true,
      message: "Wedding project created successfully!",
      project: getProject(projectId)
    });

  } catch (error) {
    console.error("Project creation error:", error);
    res.status(500).json({ error: "Unable to create project." });
  }
});

// Update basic project information
app.patch("/api/projects/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid project ID" });
  }

  const existing = db.prepare(
    "SELECT * FROM projects WHERE id = ?"
  ).get(id);

  if (!existing) {
    return res.status(404).json({ error: "Project not found" });
  }

  const allowedFields = [
    "project_name", "client_name", "client_phone",
    "start_date", "delivery_deadline", "status"
  ];

  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No valid fields supplied." });
  }

  for (const field of ["project_name", "client_name"]) {
    if (field in updates &&
      (typeof updates[field] !== "string" || !updates[field].trim())) {
      return res.status(400).json({ error: `${field} cannot be empty.` });
    }
  }

  for (const field of ["start_date", "delivery_deadline"]) {
    if (field in updates && !validDate(updates[field])) {
      return res.status(400).json({ error: `Invalid ${field}.` });
    }
  }

  if (
    ("start_date" in updates || "delivery_deadline" in updates) &&
    (updates.delivery_deadline ?? existing.delivery_deadline) <
    (updates.start_date ?? existing.start_date)
  ) {
    return res.status(400).json({
      error: "Delivery deadline cannot be before the start date."
    });
  }

  if (
    "status" in updates &&
    !["upcoming", "active", "completed", "on_hold"].includes(updates.status)
  ) {
    return res.status(400).json({ error: "Invalid project status." });
  }

  try {
    const fields = Object.keys(updates);
    const assignments = fields.map(field => `${field} = ?`);
    assignments.push("updated_at = CURRENT_TIMESTAMP");

    const values = fields.map(field => updates[field]);

    db.prepare(`
      UPDATE projects
      SET ${assignments.join(", ")}
      WHERE id = ?
    `).run(...values, id);

    res.json({
      success: true,
      message: "Project updated successfully!",
      project: getProject(id)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Unable to update project." });
  }
});

// Update photo or album progress
app.patch("/api/deliverables/:id/progress", (req, res) => {
  const id = Number(req.params.id);
  const { completed_quantity } = req.body;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid deliverable ID." });
  }

  if (!Number.isInteger(completed_quantity) || completed_quantity < 0) {
    return res.status(400).json({
      error: "Completed quantity must be a non-negative whole number."
    });
  }

  const item = db.prepare(
    "SELECT * FROM deliverables WHERE id = ?"
  ).get(id);

  if (!item) {
    return res.status(404).json({ error: "Deliverable not found." });
  }

  if (completed_quantity > item.target_quantity) {
    return res.status(400).json({
      error: "Completed quantity cannot exceed the target."
    });
  }

  db.prepare(`
    UPDATE deliverables
    SET completed_quantity = ?
    WHERE id = ?
  `).run(completed_quantity, id);

  res.json({
    success: true,
    message: "Progress updated successfully!",
    deliverable: db.prepare(
      "SELECT * FROM deliverables WHERE id = ?"
    ).get(id)
  });
});

// ==========================================
// TASK MANAGEMENT APIs
// ==========================================
// ==========================================
// TEAM MEMBERS API
// ==========================================

// GET all team members
app.get("/api/team-members", (req, res) => {
  try {
    const members = db.prepare(`
      SELECT id, name, role, is_owner, created_at
      FROM team_members
      ORDER BY is_owner DESC, name ASC
    `).all();

    res.json({
      success: true,
      count: members.length,
      members
    });
  } catch (error) {
    console.error("Get team members error:", error);
    res.status(500).json({ error: "Unable to fetch team members." });
  }
});

// ADD a team member
app.post("/api/team-members", (req, res) => {
  try {
    const { name, role = "" } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        error: "Team member name is required."
      });
    }

    if (typeof role !== "string") {
      return res.status(400).json({
        error: "Invalid team member role."
      });
    }

    const result = db.prepare(`
      INSERT INTO team_members (name, role, is_owner)
      VALUES (?, ?, 0)
    `).run(name.trim(), role.trim());

    const member = db.prepare(`
      SELECT * FROM team_members WHERE id = ?
    `).get(Number(result.lastInsertRowid));

    res.status(201).json({
      success: true,
      message: "Team member added successfully!",
      member
    });
  } catch (error) {
    console.error("Add team member error:", error);
    res.status(500).json({ error: "Unable to add team member." });
  }
});

// UPDATE a team member
app.patch("/api/team-members/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid team member ID." });
  }

  const existing = db.prepare(
    "SELECT * FROM team_members WHERE id = ?"
  ).get(id);

  if (!existing) {
    return res.status(404).json({ error: "Team member not found." });
  }

  const { name, role } = req.body;

  if (name !== undefined &&
      (typeof name !== "string" || !name.trim())) {
    return res.status(400).json({ error: "Invalid member name." });
  }

  if (role !== undefined && typeof role !== "string") {
    return res.status(400).json({ error: "Invalid member role." });
  }

  if (name === undefined && role === undefined) {
    return res.status(400).json({ error: "No fields to update." });
  }

  db.prepare(`
    UPDATE team_members
    SET name = ?, role = ?
    WHERE id = ?
  `).run(
    name !== undefined ? name.trim() : existing.name,
    role !== undefined ? role.trim() : existing.role,
    id
  );

  res.json({
    success: true,
    message: "Team member updated successfully!",
    member: db.prepare(
      "SELECT * FROM team_members WHERE id = ?"
    ).get(id)
  });
});

// DELETE a team member
app.delete("/api/team-members/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid team member ID." });
  }

  const member = db.prepare(
    "SELECT * FROM team_members WHERE id = ?"
  ).get(id);

  if (!member) {
    return res.status(404).json({ error: "Team member not found." });
  }

  if (member.is_owner === 1) {
    return res.status(403).json({
      error: "The owner profile cannot be deleted."
    });
  }

  db.prepare(
    "DELETE FROM team_members WHERE id = ?"
  ).run(id);

  res.json({
    success: true,
    message: "Team member deleted successfully. Their tasks have been preserved."
  });
});
// GET all tasks
// Optional filter: /api/tasks?project_id=3
app.get("/api/tasks", (req, res) => {
  try {
    const projectId = req.query.project_id;

    let tasks;

    if (projectId !== undefined) {
      const id = Number(projectId);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: "Invalid project ID." });
      }

      tasks = db.prepare(`
        SELECT tasks.*,
       projects.project_name,
       events.event_name,
       team_members.name AS assignee_name,
       team_members.role AS assignee_role
        FROM tasks
        JOIN projects ON projects.id = tasks.project_id
        LEFT JOIN events ON events.id = tasks.event_id
        LEFT JOIN team_members
ON team_members.id = tasks.assignee_id
        WHERE tasks.project_id = ?
        ORDER BY
          CASE tasks.status
            WHEN 'todo' THEN 1
            WHEN 'in_progress' THEN 2
            ELSE 3
          END,
          tasks.due_date
      `).all(id);
    } else {
      tasks = db.prepare(`
  SELECT
    tasks.*,
    projects.project_name,
    events.event_name,
    team_members.name AS assignee_name,
    team_members.role AS assignee_role
  FROM tasks
  JOIN projects ON projects.id = tasks.project_id
  LEFT JOIN events ON events.id = tasks.event_id
  LEFT JOIN team_members ON team_members.id = tasks.assignee_id
  ORDER BY tasks.due_date
`).all();
    }

    res.json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({ error: "Unable to fetch tasks." });
  }
});

// GET tasks for one project

app.get("/api/projects/:id/tasks", (req, res) => {
  const projectId = Number(req.params.id);

  if (!Number.isInteger(projectId) || projectId <= 0) {
    return res.status(400).json({ error: "Invalid project ID." });
  }

  const project = db.prepare(
    "SELECT id FROM projects WHERE id = ?"
  ).get(projectId);

  if (!project) {
    return res.status(404).json({ error: "Project not found." });
  }

  const tasks = db.prepare(`
   SELECT tasks.*,
       projects.project_name,
       events.event_name,
       team_members.name AS assignee_name,
       team_members.role AS assignee_role
    FROM tasks
    JOIN projects ON projects.id = tasks.project_id
    LEFT JOIN events ON events.id = tasks.event_id
    LEFT JOIN team_members
ON team_members.id = tasks.assignee_id
    WHERE tasks.project_id = ?
    ORDER BY tasks.due_date
  `).all(projectId);

  res.json({
    success: true,
    count: tasks.length,
    tasks
  });

});

// CREATE a task
app.post("/api/tasks", (req, res) => {
  try {
    const {
      project_id,
      event_id = null,
      task_name,
      description = "",
      priority = "medium",
      status = "todo",
      start_date = null,
      due_date = null,
      assignee_id = null
    } = req.body;

    const projectId = Number(project_id);

    if (!Number.isInteger(projectId) || projectId <= 0) {
      return res.status(400).json({ error: "A valid project is required." });
    }

    const project = db.prepare(
      "SELECT * FROM projects WHERE id = ?"
    ).get(projectId);

    if (!project) {
      return res.status(404).json({ error: "Project not found." });
    }

    const owner = db.prepare(`
  SELECT id FROM team_members WHERE is_owner = 1
`).get();

if (!owner) {
  return res.status(500).json({
    error: "Default owner profile not found."
  });
}

const assigneeId =
  assignee_id == null ? owner.id : Number(assignee_id);

const assignee = db.prepare(
  "SELECT id FROM team_members WHERE id = ?"
).get(assigneeId);

if (!assignee) {
  return res.status(400).json({
    error: "Selected team member does not exist."
  });
}

    if (typeof task_name !== "string" || !task_name.trim()) {
      return res.status(400).json({ error: "Task name is required." });
    }

    if (typeof description !== "string") {
      return res.status(400).json({ error: "Invalid task description." });
    }

    if (!priorities.includes(priority)) {
      return res.status(400).json({ error: "Invalid task priority." });
    }

    if (!taskStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid task status." });
    }

    if (start_date !== null && !validDate(start_date)) {
      return res.status(400).json({ error: "Invalid start date." });
    }

    if (due_date !== null && !validDate(due_date)) {
      return res.status(400).json({ error: "Invalid due date." });
    }

    if (start_date && due_date && due_date < start_date) {
      return res.status(400).json({
        error: "Due date cannot be before the start date."
      });
    }

    let eventId = null;

    if (event_id !== null) {
      eventId = Number(event_id);

      if (!Number.isInteger(eventId) || eventId <= 0) {
        return res.status(400).json({ error: "Invalid event ID." });
      }

      const event = db.prepare(
        "SELECT * FROM events WHERE id = ? AND project_id = ?"
      ).get(eventId, projectId);

      if (!event) {
        return res.status(400).json({
          error: "Selected event does not belong to this project."
        });
      }
    }

    const result = db.prepare(`
  INSERT INTO tasks (
    project_id, event_id, task_name, description,
    priority, status, start_date, due_date, assignee_id
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(
  projectId,
  eventId,
  task_name.trim(),
  description.trim(),
  priority,
  status,
  start_date,
  due_date,
  assigneeId
);

    res.status(201).json({
      success: true,
      message: "Task created successfully!",
      task: getTask(Number(result.lastInsertRowid))
    });

  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({ error: "Unable to create task." });
  }
});

// UPDATE a task
app.patch("/api/tasks/:id", (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid task ID." });
    }

    const existing = db.prepare(
      "SELECT * FROM tasks WHERE id = ?"
    ).get(id);

    if (!existing) {
      return res.status(404).json({ error: "Task not found." });
    }

    const allowedFields = [
      "task_name",
      "description",
      "priority",
      "status",
      "start_date",
      "due_date",
      "event_id",
      "assignee_id"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid fields supplied." });
    }

    if (
      "task_name" in updates &&
      (typeof updates.task_name !== "string" || !updates.task_name.trim())
    ) {
      return res.status(400).json({ error: "Task name cannot be empty." });
    }

    if ("description" in updates && typeof updates.description !== "string") {
      return res.status(400).json({ error: "Invalid description." });
    }

    if ("priority" in updates && !priorities.includes(updates.priority)) {
      return res.status(400).json({ error: "Invalid priority." });
    }

    if ("status" in updates && !taskStatuses.includes(updates.status)) {
      return res.status(400).json({ error: "Invalid status." });
    }

    for (const field of ["start_date", "due_date"]) {
      if (
        field in updates &&
        updates[field] !== null &&
        !validDate(updates[field])
      ) {
        return res.status(400).json({ error: `Invalid ${field}.` });
      }
    }

    const newStartDate = updates.start_date ?? existing.start_date;
    const newDueDate = updates.due_date ?? existing.due_date;

    if (newStartDate && newDueDate && newDueDate < newStartDate) {
      return res.status(400).json({
        error: "Due date cannot be before the start date."
      });
    }

    if ("event_id" in updates) {
      if (updates.event_id === null) {
        updates.event_id = null;
      } else {
        const eventId = Number(updates.event_id);

        if (!Number.isInteger(eventId) || eventId <= 0) {
          return res.status(400).json({ error: "Invalid event ID." });
        }

        const event = db.prepare(
          "SELECT id FROM events WHERE id = ? AND project_id = ?"
        ).get(eventId, existing.project_id);

        if (!event) {
          return res.status(400).json({
            error: "Selected event does not belong to this project."
          });
        }

        updates.event_id = eventId;
      }
    }

    const fields = Object.keys(updates);
    const assignments = fields.map(field => `${field} = ?`);

    assignments.push("updated_at = CURRENT_TIMESTAMP");

    const values = fields.map(field => {
      if (field === "task_name" || field === "description") {
        return updates[field].trim();
      }

      return updates[field];
    });

    db.prepare(`
      UPDATE tasks
      SET ${assignments.join(", ")}
      WHERE id = ?
    `).run(...values, id);

    res.json({
      success: true,
      message: "Task updated successfully!",
      task: getTask(id)
    });

  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({ error: "Unable to update task." });
  }
});

// DELETE a task
app.delete("/api/tasks/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid task ID." });
  }

  const result = db.prepare(
    "DELETE FROM tasks WHERE id = ?"
  ).run(id);

  if (result.changes === 0) {
    return res.status(404).json({ error: "Task not found." });
  }

  res.json({
    success: true,
    message: "Task deleted successfully!"
  });
});

// Permanently delete an archived project
app.delete("/api/projects/:id", (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      error: "Invalid project ID."
    });
  }

  if (req.body?.confirmation !== true) {
    return res.status(400).json({
      error: "Confirmation is required to permanently delete a project."
    });
  }

  const project = db.prepare(
    "SELECT * FROM projects WHERE id = ?"
  ).get(id);

  if (!project) {
    return res.status(404).json({
      error: "Project not found."
    });
  }

  if (!project.archived_at) {
    return res.status(400).json({
      error: "Only archived projects can be permanently deleted."
    });
  }

  db.prepare(
    "DELETE FROM projects WHERE id = ?"
  ).run(id);

  res.json({
    success: true,
    message: "Project permanently deleted successfully!"
  });
});

app.get("/api/test-tasks", (req, res) => {
  res.json({
    success: true,
    message: "Task routes are being loaded!"
  });
});





// Upload and read Excel/CSV schedule
app.post("/api/import-schedule", upload.single("schedule"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: "Please upload an Excel or CSV file."
      });
    }

    const workbook = XLSX.read(req.file.buffer, {
      type: "buffer",
      cellDates: false
    });

    const sheetName = workbook.SheetNames[0];

    if (!sheetName) {
      return res.status(400).json({
        success: false,
        error: "The uploaded file has no worksheets."
      });
    }

    const worksheet = workbook.Sheets[sheetName];

    const rows = XLSX.utils.sheet_to_json(worksheet, {
      defval: "",
      raw: false
    });
    const groupedData = groupScheduleRows(rows);

    // Check imported projects against existing database projects
const existingProjects = db.prepare(`
  SELECT id, project_name, client_name
  FROM projects
`).all();

groupedData.projects = groupedData.projects.map(project => {
  const duplicate = existingProjects.find(existing =>
    existing.project_name.trim().toLowerCase() ===
      project.projectName.trim().toLowerCase() &&
    existing.client_name.trim().toLowerCase() ===
      project.clientName.trim().toLowerCase()
  );

  return {
    ...project,
    isDuplicate: Boolean(duplicate),
    existingProjectId: duplicate ? duplicate.id : null
  };
});

    console.log("Grouped schedule:", groupedData);

    if (rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: "The uploaded worksheet is empty."
      });
    }

    res.json({
      success: true,
      message: "Schedule uploaded and read successfully!",
      fileName: req.file.originalname,
      sheetName,
      totalRows: rows.length,
      columns: Object.keys(rows[0]),
      rows,
      groupedData
    });

  } catch (error) {
    console.error("Schedule import error:", error);

    res.status(500).json({
      success: false,
      error: "Could not read the uploaded schedule."
    });
  }
});

console.log("SCHEDULE IMPORT ROUTE REGISTERED");

app.post("/api/import-schedule/confirm", (req, res) => {
  try {
    const selectedProjects = req.body.projects;

    if (!Array.isArray(selectedProjects) || selectedProjects.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Please select at least one project to import."
      });
    }

    const importTransaction = db.transaction((projects) => {
      const imported = [];

      const findDuplicate = db.prepare(`
        SELECT id FROM projects
        WHERE LOWER(TRIM(project_name)) = LOWER(TRIM(?))
        AND LOWER(TRIM(client_name)) = LOWER(TRIM(?))
      `);

      const insertProject = db.prepare(`
        INSERT INTO projects (
          project_name,
          client_name,
          client_phone,
          booking_type,
          start_date,
          delivery_deadline,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'upcoming')
      `);

      const insertEvent = db.prepare(`
        INSERT INTO events (
          project_id,
          event_name,
          event_date,
          venue
        )
        VALUES (?, ?, ?, ?)
      `);

      const insertDeliverable = db.prepare(`
        INSERT INTO deliverables (
          project_id,
          kind,
          name,
          target_quantity,
          completed_quantity,
          due_date
        )
        VALUES (?, ?, ?, ?, 0, ?)
      `);

      for (const project of projects) {
        if (
          !project.projectName ||
          !project.clientName ||
          !["multi_event", "standalone"].includes(project.bookingType) ||
          !Array.isArray(project.events) ||
          project.events.length === 0
        ) {
          throw new Error("Invalid project data. Please review the schedule.");
        }

        const duplicate = findDuplicate.get(
          project.projectName,
          project.clientName
        );

        if (duplicate) {
          throw new Error(
            `Project "${project.projectName}" already exists.`
          );
        }

        const photoTarget = Number(project.photoTarget || 0);
        const albumTarget = Number(project.albumTarget || 0);

        if (
          !Number.isSafeInteger(photoTarget) ||
          photoTarget < 0 ||
          !Number.isSafeInteger(albumTarget) ||
          albumTarget < 0
        ) {
          throw new Error("Invalid photo or album target.");
        }

        const projectResult = insertProject.run(
          project.projectName,
          project.clientName,
          project.clientPhone || "",
          project.bookingType,
          project.projectStartDate,
          project.deliveryDeadline
        );

        const projectId = Number(projectResult.lastInsertRowid);

        for (const event of project.events) {
          insertEvent.run(
            projectId,
            event.eventName,
            event.eventDate,
            event.venue || ""
          );
        }

        if (photoTarget > 0) {
          insertDeliverable.run(
            projectId,
            "photos",
            "Wedding Photos",
            photoTarget,
            project.deliveryDeadline
          );
        }

        if (albumTarget > 0) {
          insertDeliverable.run(
            projectId,
            "albums",
            "Wedding Albums",
            albumTarget,
            project.deliveryDeadline
          );
        }

        imported.push({
          id: projectId,
          projectName: project.projectName
        });
      }

      return imported;
    });

    const importedProjects = importTransaction(selectedProjects);

    res.json({
      success: true,
      message: "Projects imported successfully!",
      totalImported: importedProjects.length,
      projects: importedProjects
    });

  } catch (error) {
    console.error("Project import error:", error);

    res.status(400).json({
      success: false,
      error: error.message || "Could not import projects."
    });
  }
});


// Start backend server
console.log("LOADED FILE:", import.meta.url);

app.listen(PORT, "0.0.0.0", () => {
  console.log("FRAMEFLOW UPDATED SERVER STARTED");
  console.log(`FrameFlow backend running at http://localhost:${PORT}`);
});
