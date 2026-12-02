
import { useEffect, useState } from "react";
import "./Reminders.css";

const API = "http://localhost:3001/api";

function Reminders() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notificationStatus, setNotificationStatus] = useState("");

  useEffect(() => {
    async function loadReminders() {
      try {
        const [tasksResponse, projectsResponse] = await Promise.all([
          fetch(`${API}/tasks`),
          fetch(`${API}/projects`),
        ]);

        if (!tasksResponse.ok || !projectsResponse.ok) {
          throw new Error("Unable to load reminders.");
        }

        const tasksData = await tasksResponse.json();
        const projectsData = await projectsResponse.json();

        setTasks(
  Array.isArray(tasksData)
    ? tasksData
    : tasksData.tasks || []
);
        setProjects(
  Array.isArray(projectsData)
    ? projectsData
    : projectsData.projects || []
);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadReminders();
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
tomorrow.setDate(today.getDate() + 1);
tomorrow.setHours(0, 0, 0, 0);

const tomorrowKey = [
  tomorrow.getFullYear(),
  String(tomorrow.getMonth() + 1).padStart(2, "0"),
  String(tomorrow.getDate()).padStart(2, "0"),
].join("-");

  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 7);

  function isWithinNextWeek(date) {
    const parsed = new Date(`${date}T00:00:00`);
    return parsed >= today && parsed <= nextWeek;
  }

  const overdueTasks = tasks.filter((task) => {
    if (!task.due_date || task.status === "completed") return false;
    return new Date(`${task.due_date}T00:00:00`) < today;
  });

  const upcomingTasks = tasks.filter((task) => {
    if (!task.due_date || task.status === "completed") return false;
    return isWithinNextWeek(task.due_date);
  });

  const upcomingEvents = projects.flatMap((project) =>
    (project.events || [])
      .filter((event) => event.event_date && isWithinNextWeek(event.event_date))
      .map((event) => ({
        id: event.id,
        title: `${project.project_name} - ${event.event_name}`,
        date: event.event_date,
        venue: event.venue,
      }))
  );

  const upcomingDeadlines = projects.filter(
    (project) =>
      project.delivery_deadline &&
      isWithinNextWeek(project.delivery_deadline)
  );

  // ITEMS DUE TOMORROW

const tomorrowTasks = tasks.filter(
  (task) =>
    task.due_date === tomorrowKey &&
    task.status !== "completed"
);

const tomorrowEvents = projects.flatMap((project) =>
  (project.events || [])
    .filter((event) => event.event_date === tomorrowKey)
    .map((event) => ({
      ...event,
      projectName: project.project_name,
    }))
);

const tomorrowDeadlines = projects.filter(
  (project) => project.delivery_deadline === tomorrowKey
);

  function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  // REQUEST BROWSER NOTIFICATION PERMISSION

async function enableBrowserNotifications() {
  if (!("Notification" in window)) {
    setNotificationStatus(
      "Your browser does not support notifications."
    );
    return;
  }

  const permission = await Notification.requestPermission();

  if (permission === "granted") {
    setNotificationStatus("Browser notifications enabled!");

    new Notification("FrameFlow", {
      body: "Your desktop notifications are now enabled.",
    });
  } else if (permission === "denied") {
    setNotificationStatus(
      "Notifications are blocked. Please allow them in browser settings."
    );
  } else {
    setNotificationStatus("Notification permission was not granted.");
  }
}

// CHECK AND SEND ACTUAL REMINDERS

function checkAndSendNotifications() {
  if (!("Notification" in window)) {
    setNotificationStatus("Your browser does not support notifications.");
    return;
  }

  if (Notification.permission !== "granted") {
    setNotificationStatus("Please enable desktop notifications first.");
    return;
  }

  const totalReminders =
    overdueTasks.length +
    upcomingTasks.length +
    upcomingEvents.length +
    upcomingDeadlines.length;

  if (totalReminders === 0) {
    setNotificationStatus("You're all caught up! No reminders right now.");
    return;
  }

  const message = [
  `${overdueTasks.length} overdue tasks`,
  `${upcomingTasks.length} tasks due soon`,
  `${upcomingEvents.length} upcoming shoot events`,
  `${upcomingDeadlines.length} delivery deadlines`,
  "",
  `Tomorrow: ${tomorrowTasks.length} tasks,`,
  `${tomorrowEvents.length} shoot events,`,
  `${tomorrowDeadlines.length} delivery deadlines.`,
].join("\n");

  new Notification("FrameFlow - Your Reminders", {
    body: message,
    icon: "/vite.svg",
  });

  setNotificationStatus("Your reminders notification has been sent!");
}
// AUTOMATIC DAILY REMINDER NOTIFICATION

useEffect(() => {
  if (loading || error) return;

  if (!("Notification" in window)) return;
  if (Notification.permission !== "granted") return;

  const dateKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  const lastNotificationDate = localStorage.getItem(
    "frameflow-last-auto-reminder-date"
  );

  if (lastNotificationDate === dateKey) return;

  const totalReminders =
    overdueTasks.length +
    upcomingTasks.length +
    upcomingEvents.length +
    upcomingDeadlines.length;

  if (totalReminders === 0) return;

  new Notification("FrameFlow - Daily Reminders", {
  body:
    `${overdueTasks.length} overdue tasks. ` +
    `${upcomingTasks.length} tasks due soon. ` +
    `${upcomingEvents.length} upcoming events. ` +
    `${upcomingDeadlines.length} delivery deadlines. ` +
    `Tomorrow: ${tomorrowTasks.length} tasks, ` +
    `${tomorrowEvents.length} events, ` +
    `${tomorrowDeadlines.length} deadlines.`,
});

  localStorage.setItem("frameflow-last-auto-reminder-date", dateKey);

}, [
  loading,
  error,
  overdueTasks.length,
  upcomingTasks.length,
  upcomingEvents.length,
  upcomingDeadlines.length,
  tomorrowTasks.length,
tomorrowEvents.length,
tomorrowDeadlines.length,
]);

  if (loading) {
    return <div className="reminders-page">Loading reminders...</div>;
  }

  if (error) {
    return <div className="reminders-page">{error}</div>;
  }

  return (
    <div className="reminders-page">
      <h1>Reminders & Notifications</h1>

        <div className="notification-controls">
  <button
    className="enable-notifications-button"
    onClick={enableBrowserNotifications}
  >
    🔔 Enable Desktop Notifications
  </button>

  <button
  className="enable-notifications-button"
  onClick={checkAndSendNotifications}
>
  📢 Check Reminders Now
</button>

  {notificationStatus && (
    <p className="notification-status">
      {notificationStatus}
    </p>
  )}
</div>

      <p className="reminders-subtitle">
        Your overdue items and upcoming schedules for the next 7 days.
      </p>

      <div className="reminder-summary">
        <div className="reminder-card overdue">
          <h2>{overdueTasks.length}</h2>
          <p>Overdue Tasks</p>
        </div>


      {/* DUE TOMORROW SECTION */}
      <section className="reminder-section">
        <h2>📅 Due Tomorrow</h2>

        <h3>Tasks</h3>
        {tomorrowTasks.length === 0 ? (
          <p>No tasks due tomorrow.</p>
        ) : (
          tomorrowTasks.map((task) => (
            <div className="reminder-item" key={task.id}>
              <strong>{task.task_name}</strong>
              <span>Due: {formatDate(task.due_date)}</span>
              <span className="reminder-tag">Tomorrow</span>
            </div>
          ))
        )}

        <h3>Shoot Events</h3>
        {tomorrowEvents.length === 0 ? (
          <p>No shoot events scheduled for tomorrow.</p>
        ) : (
          tomorrowEvents.map((event) => (
            <div className="reminder-item" key={event.id}>
              <div>
                <strong>{event.projectName} - {event.event_name}</strong>
                {event.venue && <p>{event.venue}</p>}
              </div>
              <span>{formatDate(event.event_date)}</span>
            </div>
          ))
        )}

        <h3>Delivery Deadlines</h3>
        {tomorrowDeadlines.length === 0 ? (
          <p>No project delivery deadlines tomorrow.</p>
        ) : (
          tomorrowDeadlines.map((project) => (
            <div className="reminder-item" key={project.id}>
              <strong>{project.project_name}</strong>
              <span>{formatDate(project.delivery_deadline)}</span>
            </div>
          ))
        )}
      </section>


        <div className="reminder-card">
          <h2>{upcomingTasks.length}</h2>
          <p>Tasks Due Soon</p>
        </div>

        <div className="reminder-card">
          <h2>{upcomingEvents.length}</h2>
          <p>Upcoming Shoot Events</p>
        </div>

        <div className="reminder-card">
          <h2>{upcomingDeadlines.length}</h2>
          <p>Delivery Deadlines</p>
        </div>
      </div>

      <section className="reminder-section">
        <h2>Overdue Tasks</h2>
        {overdueTasks.length === 0 ? (
          <p>No overdue tasks. Great work!</p>
        ) : (
          overdueTasks.map((task) => (
            <div className="reminder-item" key={task.id}>
              <strong>{task.task_name}</strong>
              <span>Due: {formatDate(task.due_date)}</span>
              <span className="reminder-tag overdue-tag">Overdue</span>
            </div>
          ))
        )}
      </section>

      <section className="reminder-section">
        <h2>Tasks Due Soon</h2>
        {upcomingTasks.length === 0 ? (
          <p>No tasks due in the next 7 days.</p>
        ) : (
          upcomingTasks.map((task) => (
            <div className="reminder-item" key={task.id}>
              <strong>{task.task_name}</strong>
              <span>Due: {formatDate(task.due_date)}</span>
              <span className="reminder-tag">Upcoming</span>
            </div>
          ))
        )}
      </section>

      <section className="reminder-section">
        <h2>Upcoming Shoot Events</h2>
        {upcomingEvents.length === 0 ? (
          <p>No shoot events in the next 7 days.</p>
        ) : (
          upcomingEvents.map((event) => (
            <div className="reminder-item" key={event.id}>
              <div>
                <strong>{event.title}</strong>
                {event.venue && <p>{event.venue}</p>}
              </div>
              <span>{formatDate(event.date)}</span>
            </div>
          ))
        )}
      </section>

      <section className="reminder-section">
        <h2>Upcoming Delivery Deadlines</h2>
        {upcomingDeadlines.length === 0 ? (
          <p>No delivery deadlines in the next 7 days.</p>
        ) : (
          upcomingDeadlines.map((project) => (
            <div className="reminder-item" key={project.id}>
              <strong>{project.project_name}</strong>
              <span>{formatDate(project.delivery_deadline)}</span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default Reminders;
