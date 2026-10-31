
import { useState } from "react";
import "./App.css";

const projects = [
  {
    id: 1,
    name: "Sharma Wedding",
    client: "Rahul & Priya",
    date: "15 Nov 2026",
    deadline: "30 Nov 2026",
    progress: 72,
    photos: "2,400 / 3,500",
    status: "In Progress",
  },
  {
    id: 2,
    name: "Reddy Wedding",
    client: "Arjun & Sneha",
    date: "20 Nov 2026",
    deadline: "05 Dec 2026",
    progress: 38,
    photos: "950 / 2,500",
    status: "In Progress",
  },
  {
    id: 3,
    name: "Kiran Engagement",
    client: "Kiran & Anjali",
    date: "08 Nov 2026",
    deadline: "05 Nov 2026",
    progress: 90,
    photos: "1,800 / 2,000",
    status: "Almost Done",
  },
];

const tasks = [
  { title: "Complete Sharma wedding edits", project: "Sharma Wedding", due: "Today", priority: "High" },
  { title: "Select reception highlights", project: "Reddy Wedding", due: "Tomorrow", priority: "Medium" },
  { title: "Finalize engagement album", project: "Kiran Engagement", due: "02 Nov", priority: "High" },
];

function App() {
  const [active, setActive] = useState("Overview");
  const [showForm, setShowForm] = useState(false);

  const navigation = [
    { name: "Overview", icon: "◫" },
    { name: "Projects", icon: "▣" },
    { name: "Tasks", icon: "☑" },
    { name: "Calendar", icon: "▦" },
    { name: "Reports", icon: "▤" },
    { name: "AI Assistant", icon: "✧" },
  ];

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
          {navigation.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${active === item.name ? "active" : ""}`}
              onClick={() => setActive(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
              {item.name === "AI Assistant" && <small>AI</small>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile">
            <div className="avatar">P</div>
            <div>
              <strong>Photographer</strong>
              <span>Personal Workspace</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / {active}</span>
            <h1>{active === "Overview" ? "Good afternoon!" : active}</h1>
            <p>Let's keep your photography work on track.</p>
          </div>
          <button className="primary-btn" onClick={() => setShowForm(!showForm)}>
            + New Project
          </button>
        </header>

        {showForm && (
          <div className="notice">
            Project creation will be connected to the database in Phase 2.
            <button onClick={() => setShowForm(false)}>Close</button>
          </div>
        )}

        {active === "Overview" || active === "Projects" ? (
          <>
            <section className="stats">
              <Stat label="Active Projects" value="08" detail="Currently managing" icon="▣" />
              <Stat label="Pending Tasks" value="24" detail="Across all projects" icon="☑" />
              <Stat label="Completed Work" value="68%" detail="Overall progress" icon="↗" />
              <Stat label="Upcoming Deadlines" value="05" detail="Within 7 days" icon="◷" />
            </section>

            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Wedding Projects</h2>
                  <p>Monitor your active shoots and editing progress.</p>
                </div>
                <button className="text-btn" onClick={() => setActive("Projects")}>
                  View all →
                </button>
              </div>

              <div className="project-grid">
                {projects.map((project) => (
                  <article className="project-card" key={project.id}>
                    <div className="project-top">
                      <div className="project-icon">📷</div>
                      <span className="status">{project.status}</span>
                    </div>
                    <h3>{project.name}</h3>
                    <p className="client">{project.client}</p>
                    <div className="project-meta">
                      <span>Shoot: {project.date}</span>
                      <span>Due: {project.deadline}</span>
                    </div>
                    <div className="progress-label">
                      <span>Editing progress</span>
                      <strong>{project.progress}%</strong>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${project.progress}%` }} />
                    </div>
                    <div className="photo-count">{project.photos} photos edited</div>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="placeholder">
            <div className="placeholder-icon">✧</div>
            <h2>{active}</h2>
            <p>This module will be developed in an upcoming phase.</p>
          </section>
        )}

        <section className="section">
          <div className="section-heading">
            <div>
              <h2>Today's Priorities</h2>
              <p>Tasks that need your attention.</p>
            </div>
            <button className="text-btn" onClick={() => setActive("Tasks")}>
              View tasks →
            </button>
          </div>

          <div className="task-list">
            {tasks.map((task, index) => (
              <div className="task" key={index}>
                <div className="task-check" />
                <div className="task-info">
                  <strong>{task.title}</strong>
                  <span>{task.project}</span>
                </div>
                <span className={`priority ${task.priority.toLowerCase()}`}>
                  {task.priority}
                </span>
                <span className="due-date">{task.due}</span>
              </div>
            ))}
          </div>
        </section>

        <footer>FrameFlow · Your photography, better organized.</footer>
      </main>
    </div>
  );
}

function Stat({ label, value, detail, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <h2>{value}</h2>
      <p>{detail}</p>
    </div>
  );
}

export default App;
