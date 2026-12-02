
import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import "./Analytics.css";

const API = "http://localhost:3001/api";

function Analytics() {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [performanceFilter, setPerformanceFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchAnalyticsData() {
  try {
    setLoading(true);
    setError("");

    const [projectRes, taskRes, teamRes] = await Promise.all([
      fetch(`${API}/projects`),
      fetch(`${API}/tasks`),
      fetch(`${API}/team-members`),
    ]);

    if (!projectRes.ok || !taskRes.ok || !teamRes.ok) {
      throw new Error("Unable to load analytics data.");
    }

    const [projectData, taskData, teamData] = await Promise.all([
      projectRes.json(),
      taskRes.json(),
      teamRes.json(),
    ]);

    setProjects(Array.isArray(projectData) ? projectData : projectData.projects || []);
    setTasks(Array.isArray(taskData) ? taskData : taskData.tasks || []);
    setTeamMembers(Array.isArray(teamData) ? teamData : teamData.teamMembers || []);
  } catch (err) {
    setError(err.message || "Something went wrong.");
  } finally {
    setLoading(false);
  }
}

useEffect(() => {
  fetchAnalyticsData();
}, []);

  if (loading) {
    return <div className="analytics-page">Loading analytics...</div>;
  }

  if (error) {
    return <div className="analytics-page">Error: {error}</div>;
  }

  const totalProjects = projects.length;
  const activeProjects = projects.filter(
    (project) => project.status === "active"
  ).length;
  const completedProjects = projects.filter(
    (project) => project.status === "completed"
  ).length;


  const taskCompletionRate =
  filteredTasks.length > 0
    ? Math.round((completedTasks / filteredTasks.length) * 100)
    : 0;
  const pendingTasks = filteredTasks.filter(
    (task) => task.status === "todo"
  ).length;
  const inProgressTasks = filteredTasks.filter(
    (task) => task.status === "in_progress"
  ).length;
  const now = new Date();

const currentMonthStart = new Date(
  now.getFullYear(),
  now.getMonth(),
  1
);

const currentYearStart = new Date(
  now.getFullYear(),
  0,
  1
);

const lastMonthStart = new Date(
  now.getFullYear(),
  now.getMonth() - 1,
  1
);

const filteredProjectsByDate = projects.filter((project) => {
  const date = new Date(project.start_date + "T00:00:00");

  if (dateFilter === "all") return true;

  if (dateFilter === "this-month") {
    return date >= currentMonthStart && date <= now;
  }

  if (dateFilter === "last-month") {
    return date >= lastMonthStart && date < currentMonthStart;
  }

  if (dateFilter === "this-year") {
    return date >= currentYearStart && date <= now;
  }

  return true;
});

const filteredTasks = tasks.filter((task) => {
  if (dateFilter === "all") return true;

  if (!task.due_date) return false;

  const date = new Date(task.due_date + "T00:00:00");

  if (dateFilter === "this-month") {
    return (
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear()
    );
  }

  if (dateFilter === "last-month") {
    return (
      date.getMonth() === lastMonthStart.getMonth() &&
      date.getFullYear() === lastMonthStart.getFullYear()
    );
  }

  if (dateFilter === "this-year") {
    return date.getFullYear() === now.getFullYear();
  }

  return true;
});
  const completedTasks = filteredTasks.filter(
    (task) => task.status === "completed"
  ).length;

  const today = new Date();
const todayKey = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");

const overdueTasks = tasks.filter(
  (task) =>
    task.due_date &&
    task.due_date < todayKey &&
    task.status !== "completed"
).length;


const teamPerformanceData = teamMembers.map((member) => {
 const memberTasks = filteredTasks.filter(
    (task) => task.assignee_id === member.id
  );

  const completed = memberTasks.filter(
    (task) => task.status === "completed"
  ).length;

  const pending = memberTasks.length - completed;

  return {
    name: member.name,
    assigned: memberTasks.length,
    completed,
    pending,
  };
});



const deliverableProgressData = filteredProjectsByDate.map((project) => {
  const deliverables = project.deliverables || [];

  const photos = deliverables.filter(
    (item) => item.kind === "photos"
  );

//   const albums = deliverables.filter(
//     (item) => item.kind === "albums"
//   );

  return {
    name: project.project_name,
    photosTarget: photos.reduce(
      (sum, item) => sum + Number(item.target_quantity || 0),
      0
    ),
    photosCompleted: photos.reduce(
      (sum, item) => sum + Number(item.completed_quantity || 0),
      0
    ),
    photosRemaining: Math.max(
  0,
  photos.reduce(
    (sum, item) => sum + Number(item.target_quantity || 0),
    0
  ) -
  photos.reduce(
    (sum, item) => sum + Number(item.completed_quantity || 0),
    0
  )
),
    // albumsTarget: albums.reduce(
    //   (sum, item) => sum + Number(item.target_quantity || 0),
    //   0
    // ),
    // albumsCompleted: albums.reduce(
    //   (sum, item) => sum + Number(item.completed_quantity || 0),
    //   0
    // ),
  };
});

const filteredProjects = deliverableProgressData.filter((project) => {
  const completion =
    project.photosTarget > 0
      ? Math.round(
          (project.photosCompleted / project.photosTarget) * 100
        )
      : 0;

  const status =
    completion >= 75
      ? "On Track"
      : completion >= 30
      ? "In Progress"
      : "Needs Attention";

  if (performanceFilter === "all") return true;

  return status === performanceFilter;
});

const totalPhotosTarget = deliverableProgressData.reduce(
  (sum, project) => sum + project.photosTarget,
  0
);


const totalPhotosEdited = deliverableProgressData.reduce(
  (sum, project) => sum + project.photosCompleted,
  0
);

const totalPhotosRemaining = deliverableProgressData.reduce(
  (sum, project) => sum + project.photosRemaining,
  0
);

const photographyCompletionRate =
  totalPhotosTarget > 0
    ? Math.round((totalPhotosEdited / totalPhotosTarget) * 100)
    : 0;


  const taskChartData = [
    { name: "Pending", value: pendingTasks },
    { name: "In Progress", value: inProgressTasks },
    { name: "Completed", value: completedTasks },
  ];

  const projectChartData = [
    { name: "Active", count: activeProjects },
    { name: "Completed", count: completedProjects },
    {
      name: "Upcoming",
      count: projects.filter((project) => project.status === "upcoming").length,
    },
    {
      name: "On Hold",
      count: projects.filter((project) => project.status === "on_hold").length,
    },
  ];

  return (
    <div className="analytics-page">
      <div className="analytics-header">
        <div>
            <h1>Reports & Analytics</h1>
            <p>Understand your photography business at a glance.</p>
        </div>

        <select
  value={dateFilter}
  onChange={(e) => setDateFilter(e.target.value)}
>
  <option value="all">All Time</option>
  <option value="this-month">This Month</option>
  <option value="last-month">Last Month</option>
  <option value="this-year">This Year</option>
</select>

        <button
            onClick={fetchAnalyticsData}
            disabled={loading}
        >
            {loading ? "Refreshing..." : "Refresh Analytics"}
        </button>
        </div>

      <div className="analytics-summary">
        <div className="analytics-card">
          <h3>Total Projects</h3>
          <strong>{totalProjects}</strong>
        </div>



        <div className="analytics-card">
          <h3>Active Projects</h3>
          <strong>{activeProjects}</strong>
        </div>

        <div className="analytics-card">
          <h3>Completed Projects</h3>
          <strong>{completedProjects}</strong>
        </div>

        <div className="analytics-card">
          <h3>Total Team Members</h3>
          <strong>{teamMembers.length}</strong>
        </div>

        <div className="analytics-card">
        <h3>Overdue Tasks</h3>
        <strong>{overdueTasks}</strong>
        </div>
        <div className="analytics-card">
        <h3>Task Completion</h3>
        <strong>{taskCompletionRate}%</strong>
        </div>
      </div>

      <div className="analytics-task-summary analytics-photo-summary">
  <h2>Photography Summary</h2>

  <p>
  Photography Completion: {photographyCompletionRate}%
</p>

<div className="analytics-progress-track">
  <div
    className="analytics-progress-fill"
    style={{ width: `${photographyCompletionRate}%` }}
  ></div>
</div>

  <p>Total Photos Planned: {totalPhotosTarget.toLocaleString()}</p>

  <p>Photos Edited: {totalPhotosEdited.toLocaleString()}</p>

  <p>Photos Remaining: {totalPhotosRemaining.toLocaleString()}</p>
</div>

      <div className="analytics-charts ">
        <div className="analytics-chart-card">
          <h2>Project Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={projectChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#394653" />
              <XAxis dataKey="name" stroke="#cbd5e1" />
              <YAxis allowDecimals={false} stroke="#cbd5e1" />
              <Tooltip />
              <Bar dataKey="count" fill="#d7a85d" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="analytics-chart-card">
          <h2>Task Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={taskChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={95}
                label
              >
                {taskChartData.map((entry, index) => (
                  <Cell
                    key={entry.name}
                    fill={["#e0a84f", "#4da6a6", "#65b982"][index]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>


<div className="analytics-chart-card analytics-photo-summary">
  <h2>Team Performance</h2>

  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={teamPerformanceData}>
      <CartesianGrid strokeDasharray="3 3" stroke="#394653" />
      <XAxis dataKey="name" stroke="#cbd5e1" />
      <YAxis allowDecimals={false} stroke="#cbd5e1" />
      <Tooltip />
      <Legend />

      <Bar dataKey="completed" name="Completed" fill="#65b982" />
      <Bar dataKey="pending" name="Remaining" fill="#e0a84f" />
    </BarChart>
  </ResponsiveContainer>
</div>


<div className="analytics-chart-card analytics-photo-progress">
  <h2>Photography Progress</h2>

  <ResponsiveContainer width="100%" height={350}>
    <BarChart data={deliverableProgressData}>
      <CartesianGrid strokeDasharray="3 3" stroke="#394653" />
      <XAxis dataKey="name" stroke="#cbd5e1" />
      <YAxis allowDecimals={false} stroke="#cbd5e1" />
      <Tooltip />
      <Legend />

      <Bar
        dataKey="photosCompleted"
        name="Photos Edited"
        fill="#65b982"
      />

      <Bar
        dataKey="photosRemaining"
        name="Photos Remaining"
        fill="#e0a84f"
      />
    </BarChart>
  </ResponsiveContainer>
</div>

    <div className="analytics-task-summary analytics-photo-summary">
        <h2>Task Overview</h2>
        <p>Task Completion: {taskCompletionRate}%</p>
        <div className="analytics-progress-track">
        <div
            className="analytics-progress-fill"
            style={{ width: `${taskCompletionRate}%` }}
        ></div>
        </div>
        <p>Pending tasks: {pendingTasks}</p>
        <p>In-progress tasks: {inProgressTasks}</p>
        <p>Completed tasks: {completedTasks}</p>
      </div>
                <div className="analytics-project-table">
  <div className="analytics-project-table-header">
    <h2>Project-wise Photography Performance</h2>

    <select
      value={performanceFilter}
      onChange={(e) => setPerformanceFilter(e.target.value)}
    >
      <option value="all">All Projects</option>
      <option value="On Track">On Track</option>
      <option value="In Progress">In Progress</option>
      <option value="Needs Attention">Needs Attention</option>
    </select>
  </div>

  <div className="analytics-table-wrapper">
    <table>
      <thead>
        <tr>
          <th>Project</th>
          <th>Photo Target</th>
          <th>Photos Edited</th>
          <th>Remaining</th>
          <th>Completion</th>
          <th>Performance Status</th>
        </tr>
      </thead>

      <tbody>
        {filteredProjects.length === 0 && (
  <tr>
    <td colSpan="6" className="analytics-empty">
      No projects found for this status.
    </td>
  </tr>
)}
        {filteredProjects.map((project, index) => {
          const completion =
            project.photosTarget > 0
              ? Math.round(
                  (project.photosCompleted / project.photosTarget) * 100
                )
              : 0;
              const performanceStatus =
                completion >= 75
                    ? "On Track"
                    : completion >= 30
                    ? "In Progress"
                    : "Needs Attention";

          return (
            <tr key={`${project.name}-${index}`}>
              <td>{project.name}</td>
              <td>{project.photosTarget.toLocaleString()}</td>
              <td>{project.photosCompleted.toLocaleString()}</td>
              <td>{project.photosRemaining.toLocaleString()}</td>
              <td>
  <div className="analytics-project-progress">
    <div className="analytics-project-progress-track">
      <div
        className="analytics-project-progress-fill"
        style={{ width: `${completion}%` }}
      ></div>
    </div>

    <span>{completion}%</span>
  </div>
</td>
<td>
  <span className={`analytics-status ${performanceStatus
    .toLowerCase()
    .replaceAll(" ", "-")}`}>
    {performanceStatus}
  </span>
</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
</div>

    </div>

  );
}

export default Analytics;
