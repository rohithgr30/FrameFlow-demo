
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

// Find the server directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create data folder if it doesn't exist
const dataDirectory = path.join(__dirname, "data");
fs.mkdirSync(dataDirectory, { recursive: true });

// Connect to SQLite database
const db = new Database(
  path.join(dataDirectory, "frameflow.db")
);

// Enable foreign key relationships
db.pragma("foreign_keys = ON");

// Enable better database performance
db.pragma("journal_mode = WAL");

// Create database tables
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_name TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_phone TEXT DEFAULT '',
    booking_type TEXT NOT NULL
      CHECK(booking_type IN ('multi_event', 'standalone')),
    start_date TEXT NOT NULL,
    delivery_deadline TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'upcoming'
      CHECK(status IN ('upcoming', 'active', 'completed', 'on_hold')),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    event_name TEXT NOT NULL,
    event_date TEXT NOT NULL,
    venue TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS deliverables (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    kind TEXT NOT NULL
      CHECK(kind IN ('photos', 'albums')),
    name TEXT NOT NULL,
    target_quantity INTEGER NOT NULL DEFAULT 0
      CHECK(target_quantity >= 0),
    completed_quantity INTEGER NOT NULL DEFAULT 0
      CHECK(completed_quantity >= 0),
    due_date TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS team_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT DEFAULT '',
    is_owner INTEGER NOT NULL DEFAULT 0
      CHECK(is_owner IN (0, 1)),
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    event_id INTEGER,
    task_name TEXT NOT NULL,
    description TEXT DEFAULT '',

    priority TEXT NOT NULL DEFAULT 'medium'
      CHECK(priority IN ('low', 'medium', 'high')),

    status TEXT NOT NULL DEFAULT 'todo'
      CHECK(status IN ('todo', 'in_progress', 'completed')),

    start_date TEXT,
    due_date TEXT,

    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE,

    FOREIGN KEY(event_id)
      REFERENCES events(id)
      ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_project_id
  ON tasks(project_id);

  CREATE INDEX IF NOT EXISTS idx_tasks_event_id
  ON tasks(event_id);

  CREATE INDEX IF NOT EXISTS idx_tasks_due_date
  ON tasks(due_date);
`);

// --------------------------------------------------
// DATABASE MIGRATION: PROJECT ARCHIVING
// --------------------------------------------------

// Check whether archived_at already exists
const projectColumns = db.pragma("table_info(projects)");

const hasArchivedAtColumn = projectColumns.some(
  column => column.name === "archived_at"
);

// Add archived_at only if it doesn't exist
if (!hasArchivedAtColumn) {
  db.exec(`
    ALTER TABLE projects
    ADD COLUMN archived_at TEXT
  `);

  console.log("Project archiving column added successfully.");
}

// Index for faster active and archived project filtering
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_projects_archived_at
  ON projects(archived_at);
`);
// --------------------------------------------------
// DATABASE MIGRATION: TASK ASSIGNMENTS
// --------------------------------------------------

// Check whether assignee_id already exists
const taskColumns = db.pragma("table_info(tasks)");

const hasAssigneeColumn = taskColumns.some(
  column => column.name === "assignee_id"
);

// Add assignee_id only if it doesn't exist
if (!hasAssigneeColumn) {
  db.exec(`
    ALTER TABLE tasks
    ADD COLUMN assignee_id INTEGER
    REFERENCES team_members(id)
    ON DELETE SET NULL
  `);

  console.log("Task assignment column added successfully.");
  }
  db.exec(`
  CREATE TABLE IF NOT EXISTS photo_workflow (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL UNIQUE,

    photos_received INTEGER NOT NULL DEFAULT 0,
    photos_selected INTEGER NOT NULL DEFAULT 0,
    editing_completed INTEGER NOT NULL DEFAULT 0,
    client_approved INTEGER NOT NULL DEFAULT 0,
    photos_delivered INTEGER NOT NULL DEFAULT 0,

    album_design_status TEXT NOT NULL DEFAULT 'not_started'
      CHECK(album_design_status IN ('not_started', 'in_progress', 'completed')),

    albums_delivered INTEGER NOT NULL DEFAULT 0,

    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY(project_id)
      REFERENCES projects(id)
      ON DELETE CASCADE,

    CHECK(photos_received >= 0),
    CHECK(photos_selected >= 0),
    CHECK(editing_completed >= 0),
    CHECK(client_approved >= 0),
    CHECK(photos_delivered >= 0),
    CHECK(albums_delivered >= 0)
  );
`);

console.log("Photography Workflow database setup completed!");



// --------------------------------------------------
// CREATE DEFAULT OWNER
// --------------------------------------------------

let owner = db.prepare(`
  SELECT id FROM team_members
  WHERE is_owner = 1
  LIMIT 1
`).get();

if (!owner) {
  const result = db.prepare(`
    INSERT INTO team_members (name, role, is_owner)
    VALUES (?, ?, 1)
  `).run("Me", "Owner");

  owner = { id: result.lastInsertRowid };

  console.log("Default owner profile created.");
}

// Assign existing unassigned tasks to the owner
db.prepare(`
  UPDATE tasks
  SET assignee_id = ?
  WHERE assignee_id IS NULL
`).run(owner.id);

// Ensure only one owner profile exists
db.exec(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_team_members_single_owner
  ON team_members(is_owner)
  WHERE is_owner = 1;

  CREATE INDEX IF NOT EXISTS idx_tasks_assignee_id
  ON tasks(assignee_id);
`);

console.log("FrameFlow SQLite database connected successfully!");
console.log("Workload Planner database setup completed!");

export default db;
