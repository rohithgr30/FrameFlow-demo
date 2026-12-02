import { useEffect, useState } from "react";
import "./App.css";
import ProjectForm from "./ProjectForm";
import ProjectDetails from "./ProjectDetails";
import Tasks from "./Tasks";
import TeamManagement from "./TeamManagement";
import WorkloadPlanner from "./WorkloadPlanner";
import ScheduleImport from "./ScheduleImport";
import Reminders from "./Reminders";
import Analytics from "./Analytics";

const API_URL = "http://localhost:3001/api";

function formatDate(date) {
  if (!date) return "Not set";

  const parsedDate = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getProjectDisplayData(project) {
  const deliverables = project.deliverables || [];

  const photoDeliverables = deliverables.filter(
    (item) => item.kind === "photos"
  );

  const targetPhotos = photoDeliverables.reduce(
    (total, item) => total + Number(item.target_quantity || 0),
    0
  );

  const completedPhotos = photoDeliverables.reduce(
    (total, item) => total + Number(item.completed_quantity || 0),
    0
  );

  const progress =
    targetPhotos > 0
      ? Math.round((completedPhotos / targetPhotos) * 100)
      : 0;

  const statusLabels = {
    upcoming: "Upcoming",
    active: "In Progress",
    completed: "Completed",
    on_hold: "On Hold",
  };

  return {
    id: project.id,
    name: project.project_name,
    client: project.client_name,
    date: formatDate(project.start_date),
    deadline: formatDate(project.delivery_deadline),
    progress,
    photos: `${completedPhotos.toLocaleString("en-IN")} / ${targetPhotos.toLocaleString("en-IN")}`,
    status: statusLabels[project.status] || project.status,
  };
}

function App() {
  const [active, setActive] = useState("Overview");
  const [showForm, setShowForm] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [archivedProjects, setArchivedProjects] = useState([]);

  // Fetch archived projects from the FrameFlow backend
async function fetchArchivedProjects() {
  try {
    const response = await fetch(`${API_URL}/projects?archived=true`);

    if (!response.ok) {
      throw new Error("Could not retrieve archived projects.");
    }

    const data = await response.json();

    const projectList = Array.isArray(data)
      ? data
      : data.projects || [];

    setArchivedProjects(projectList.map(getProjectDisplayData));
  } catch (err) {
    console.error("Archived projects loading error:", err);
  }
}

  // Fetch projects from the FrameFlow backend
  useEffect(() => {
    async function fetchProjects() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/projects`);

        if (!response.ok) {
          throw new Error("Could not retrieve projects from the server.");
        }

        const data = await response.json();

        const projectList = Array.isArray(data)
          ? data
          : data.projects || [];

        setProjects(projectList.map(getProjectDisplayData));
      } catch (err) {
        setError(
          "Unable to connect to FrameFlow backend. Make sure the server is running."
        );
        console.error("Project loading error:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchProjects();
  }, []);

  useEffect(() => {
  if (active === "Archived Projects") {
    fetchArchivedProjects();
  }
}, [active]);

  const navigation = [
  { name: "Overview", icon: "◫" },
  { name: "Projects", icon: "▣" },
  { name: "Tasks", icon: "☑" },
  { name: "Team Management", icon: "♟" },
  { name: "Calendar", icon: "▦" },
  { name: "Reports", icon: "▤" },
  { name: "AI Assistant", icon: "✧" },
];

  const activeProjects = projects.filter(
    (project) => project.status === "In Progress"
  ).length;

  const totalPhotos = projects.reduce((total, project) => {
    const [completed, target] = project.photos
      .split("/")
      .map((value) => Number(value.replace(/,/g, "").trim()));

    return {
      completed: total.completed + (completed || 0),
      target: total.target + (target || 0),
    };
  }, { completed: 0, target: 0 });

  const overallProgress =
    totalPhotos.target > 0
      ? Math.round((totalPhotos.completed / totalPhotos.target) * 100)
      : 0;
      if (active === "Tasks") {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">F</div>
          <div>
            <h2>FrameFlow</h2>
            <span>Photography Workspace</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          <button
            className="nav-item"
            onClick={() => setActive("Overview")}
          >
            <span>◫</span>
            Overview
          </button>

          <button
            className="nav-item active"
            onClick={() => setActive("Tasks")}
          >
            <span>✓</span>
            Tasks
          </button>
        </nav>
      </aside>

      <main className="main">
        <Tasks />
      </main>
    </div>
  );
}
if (active === "Team Management") {
  return (
    <div>
      <button
        onClick={() => setActive("Overview")}
        style={{ margin: "20px", padding: "10px 18px", cursor: "pointer" }}
      >
        ← Back to Dashboard
      </button>

      <TeamManagement />
    </div>
  );
}
if (active === "Workload Planner") {
  return (
    <div>
      <button
        onClick={() => setActive("Overview")}
        style={{ margin: "20px", padding: "10px 18px", cursor: "pointer" }}
      >
        ← Back to Dashboard
      </button>

      <WorkloadPlanner />
    </div>
  );
}


if (active === "Reminders") {
  return (
    <div>
      <button
        onClick={() => setActive("Overview")}
        style={{ margin: "20px", padding: "10px 18px", cursor: "pointer" }}
      >
        ← Back to Dashboard
      </button>

      <Reminders />
    </div>
  );
}


if (active === "Analytics") {
  return (
    <div>
      <button
        onClick={() => setActive("Overview")}
        style={{
          margin: "20px",
          padding: "10px 18px",
          cursor: "pointer",
        }}
      >
        ← Back to Dashboard
      </button>

      <Analytics />
    </div>
  );
}



if (active === "Archived Projects") {
  return (
    <div className="main">
      <header className="topbar">
        <div>
          <span className="breadcrumb">Workspace / Archived Projects</span>
          <h1>Archived Projects</h1>
          <p>View and restore your previously archived photography projects.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActive("Overview")}
        >
          ← Back to Overview
        </button>
      </header>

      <section className="content-section">
        {archivedProjects.length === 0 ? (
          <div className="empty-state">
            <h3>No archived projects</h3>
            <p>Your archived projects will appear here.</p>
          </div>
        ) : (
          <div className="projects-grid">
            {archivedProjects.map((project) => (
              <article className="project-card" key={project.id}>
                <h3>{project.name}</h3>
                <p className="client-name">
                  Client: {project.client}
                </p>
                <p>Start date: {project.date}</p>
                <p>Delivery deadline: {project.deadline}</p>

                <button
                  className="primary-button"
                  onClick={async () => {
                    try {
                      const response = await fetch(
                        `${API_URL}/projects/${project.id}/restore`,
                        { method: "PATCH" }
                      );

                      if (!response.ok) {
                        throw new Error("Could not restore project.");
                      }

                      alert("Project restored successfully!");
                      window.location.reload();
                    } catch (err) {
                      alert(err.message);
                    }
                  }}
                >
                  Restore Project
                </button>
              <button
              className="primary-button"
  onClick={async () => {
    const confirmed = window.confirm(
      `WARNING: Permanently delete ${project.name}?\n\nThis will also delete its events, tasks and deliverables. This action cannot be undone.`
    );

    if (!confirmed) return;

    const finalConfirmation = window.confirm(
      "Are you absolutely sure? This project cannot be recovered."
    );

    if (!finalConfirmation) return;

    try {
      const response = await fetch(
        `${API_URL}/projects/${project.id}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            confirmation: true
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not delete project.");
      }

      alert("Project permanently deleted!");
      fetchArchivedProjects();
    } catch (err) {
      alert(err.message);
    }
  }}
>
  Delete Permanently
</button>


              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
if (active === "Schedule Import") {
  return (
    <div className="main">
      <header className="topbar">
        <div>
          <span className="breadcrumb">
            Workspace / Schedule Import
          </span>
          <h1>Schedule Import</h1>
          <p>
            Import wedding schedules from Excel and CSV files.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setActive("Overview")}
        >
          ← Back to Overview
        </button>
      </header>

      <ScheduleImport />
    </div>
  );
}
if (selectedProjectId !== null) {
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">F</div>
          <div>
            <h2>FrameFlow</h2>
            <span>Photography Workspace</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          <button
  className={`nav-item ${active === "Tasks" ? "active" : ""}`}
  onClick={() => {
    console.log("Tasks button clicked");
    setActive("Tasks");
    setSelectedProjectId(null);
  }}
>
  <span>✓</span> Tasks
</button>

        </nav>
      </aside>

      <main className="main">
        <ProjectDetails
          projectId={selectedProjectId}
          onBack={() => setSelectedProjectId(null)}
        />
      </main>
    </div>
  );
}

return (
  <div className="app">
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">F</div>
        <div>
          <h2>FrameFlow</h2>
          <span>Photography Workspace</span>
        </div>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <nav>
        <button className="nav-item active">
          <span>◫</span>
          Overview
        </button>
        <button className="nav-item">
          <span>▦</span>
          Projects
        </button>
        <button
  className={`nav-item ${active === "Archived Projects" ? "active" : ""}`}
  onClick={() => setActive("Archived Projects")}
>
  <span>▤</span>
  Archived Projects
</button>

<button
  className={`nav-item ${active === "Schedule Import" ? "active" : ""}`}
  onClick={() => setActive("Schedule Import")}
>
  <span>📥</span>
  Schedule Import
</button>

          <button
  className={`nav-item ${active === "Tasks" ? "active" : ""}`}
  onClick={() => {
    console.log("Tasks button clicked");
    setActive("Tasks");
    setSelectedProjectId(null);
  }}
>
  <span>✓</span>
  Tasks
</button>
<button
  className={`nav-item ${active === "Team Management" ? "active" : ""}`}
  onClick={() => {
    setActive("Team Management");
    setSelectedProjectId(null);
  }}
>
  <span>♟</span>
  Team Management
</button>
<button
  className={`nav-item ${active === "Workload Planner" ? "active" : ""}`}
  onClick={() => {
    setActive("Workload Planner");
    setSelectedProjectId(null);
  }}
>
  <span>📊</span>
  Workload Planner
</button>

<button
  className={`nav-item ${active === "Reminders" ? "active" : ""}`}
  onClick={() => {
    setActive("Reminders");
    setSelectedProjectId(null);
  }}
>
  <span>🔔</span>
  Reminders
</button>


<button
  className={`nav-item ${active === "Analytics" ? "active" : ""}`}
  onClick={() => {
    setActive("Analytics");
    setSelectedProjectId(null);
  }}
>
  <span>📊</span>
  Reports & Analytics
</button>


        <button className="nav-item">
          <span>▣</span>
          Calendar
        </button>
        <button className="nav-item">
          <span>▤</span>
          Reports
        </button>
        <button className="nav-item">
          <span>✧</span>
          AI Assistant
        </button>
      </nav>

      <div className="sidebar-bottom">
        <div className="profile">
          <div className="profile-avatar">R</div>
          <div>
            <strong>My Workspace</strong>
            <span>Personal Account</span>
          </div>
        </div>
      </div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div>
          <span className="breadcrumb">Workspace / Overview</span>
          <h1>Overview</h1>
          <p>Welcome back! Here's what's happening with your shoots.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowForm(true)}
        >
          + New Project
        </button>
      </header>

      <section className="stats-grid">
        <div className="stat-card">
          <span>Total Projects</span>
          <h2>{projects.length}</h2>
          <small>All your photography projects</small>
        </div>

        <div className="stat-card">
          <span>Active Projects</span>
          <h2>
            {projects.filter((p) => p.status === "active").length}
          </h2>
          <small>Currently in progress</small>
        </div>

        <div className="stat-card">
          <span>Upcoming Projects</span>
          <h2>
            {projects.filter((p) => p.status === "upcoming").length}
          </h2>
          <small>Scheduled shoots</small>
        </div>

        <div className="stat-card">
          <span>Photo Editing Progress</span>
          <h2>{overallProgress}%</h2>
          <small>Across all projects</small>
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div>
            <h2>Your Projects</h2>
            <p>Manage and track your photography assignments.</p>
          </div>
        </div>

        {loading ? (
          <p>Loading projects...</p>
        ) : error ? (
          <p className="error-message">{error}</p>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <h3>No projects yet</h3>
            <p>Create your first photography project to get started.</p>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => (
              <article
                className="project-card"
                key={project.id}
                onClick={() => setSelectedProjectId(project.id)}
                style={{ cursor: "pointer" }}
              >
                <div className="project-card-top">
                  <span className={`status-badge ${project.status}`}>
                    {project.status}
                  </span>
                  <span className="project-date">
                    {project.startDate || "Date not set"}
                  </span>
                </div>

                <h3>{project.name}</h3>
                <p className="client-name">
                  Client: {project.client}
                </p>

                <div className="project-progress">
                  <div className="progress-label">
                    <span>Photo Editing</span>
                    <strong>{project.progress}%</strong>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>

                  <small>
                    {project.photosCompleted} / {project.photosTarget} photos
                  </small>
                </div>

                <div className="project-card-footer">
  <span>
    {project.bookingType === "multi_event"
      ? "Multiple Events"
      : "Single Event"}
  </span>

  <button
    className="primary-button"
    onClick={async (e) => {
      e.stopPropagation();

      const confirmed = window.confirm(
        `Are you sure you want to archive ${project.name}?`
      );

      if (!confirmed) return;

      try {
        const response = await fetch(
          `${API_URL}/projects/${project.id}/archive`,
          { method: "PATCH" }
        );

        if (!response.ok) {
          throw new Error("Could not archive project.");
        }

        alert("Project archived successfully!");
        window.location.reload();
      } catch (err) {
        alert(err.message);
      }
    }}
  >
    Archive
  </button>

  <span>View Details →</span>
</div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div>
            <h2>Tasks & Deadlines</h2>
            <p>Task management and deadline tracking will be added next.</p>
          </div>
        </div>

        <div className="empty-state">
          <h3>Task management coming soon</h3>
          <p>
            You'll be able to track editing tasks, album progress,
            and upcoming deadlines here.
          </p>
        </div>
      </section>
    </main>

    {showForm && (
      <ProjectForm
        onClose={() => setShowForm(false)}
        onProjectCreated={() => window.location.reload()}
      />
    )}
  </div>
);
}

export default App;