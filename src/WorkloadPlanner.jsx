
import { useEffect, useState } from "react";
import "./WorkloadPlanner.css";

const API = "http://localhost:3001/api";

function WorkloadPlanner() {
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
const [projects, setProjects] = useState([]);

  async function loadWorkload() {
    try {
      setLoading(true);
      setError("");

     const [tasksResponse, membersResponse, projectsResponse] =
  await Promise.all([
    fetch(`${API}/tasks`),
    fetch(`${API}/team-members`),
    fetch(`${API}/projects`),
  ]);

      const tasksData = await tasksResponse.json();
const membersData = await membersResponse.json();
const projectsData = await projectsResponse.json();


      if (
  !tasksResponse.ok ||
  !membersResponse.ok ||
  !projectsResponse.ok
    ) {
        throw new Error("Unable to load workload data.");
      }

      setTasks(tasksData.tasks || []);
      setMembers(membersData.members || []);
      setProjects(projectsData.projects || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWorkload();
  }, []);

  // CALENDAR DATA

const [calendarMonth, setCalendarMonth] = useState(
  () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
);

const [selectedDate, setSelectedDate] = useState(null);

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const calendarItems = [
  // Wedding events
  ...projects.flatMap((project) =>
    (project.events || [])
      .filter((event) => event.event_date)
      .map((event) => ({
        id: `event-${event.id}`,
        date: event.event_date,
        title: `${project.project_name} - ${event.event_name}`,
        type: "event",
        venue: event.venue,
      }))
  ),

  // Project start dates
  ...projects
    .filter((project) => project.start_date)
    .map((project) => ({
      id: `start-${project.id}`,
      date: project.start_date,
      title: `${project.project_name} - Project Start`,
      type: "start",
    })),

  // Delivery deadlines
  ...projects
    .filter((project) => project.delivery_deadline)
    .map((project) => ({
      id: `deadline-${project.id}`,
      date: project.delivery_deadline,
      title: `${project.project_name} - Delivery Deadline`,
      type: "deadline",
    })),

  // Task start and due dates
  ...tasks.flatMap((task) => [
    ...(task.start_date
      ? [{
          id: `task-start-${task.id}`,
          date: task.start_date,
          title: `${task.task_name} - Start`,
          type: "task",
        }]
      : []),

    ...(task.due_date
      ? [{
          id: `task-due-${task.id}`,
          date: task.due_date,
          title: `${task.task_name} - Due`,
          type: "task",
          status: task.status,
        }]
      : []),
  ]),
];

// CALENDAR MONTH SETTINGS

const calendarYear = calendarMonth.getFullYear();
const calendarMonthIndex = calendarMonth.getMonth();

const firstDayOffset = new Date(
  calendarYear,
  calendarMonthIndex,
  1
).getDay();

const daysInMonth = new Date(
  calendarYear,
  calendarMonthIndex + 1,
  0
).getDate();

const calendarDays = [
  ...Array(firstDayOffset).fill(null),
  ...Array.from(
    { length: daysInMonth },
    (_, index) =>
      new Date(calendarYear, calendarMonthIndex, index + 1)
  ),
];

const selectedDayItems = calendarItems.filter(
  (item) => item.date === selectedDate
);

const monthLabel = calendarMonth.toLocaleDateString("en-IN", {
  month: "long",
  year: "numeric",
});

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  function getMemberTasks(memberId) {
    return tasks.filter(
      (task) => Number(task.assignee_id) === Number(memberId)
    );
  }

  function getOverdueTasks(memberTasks) {
    return memberTasks.filter((task) => {
      if (!task.due_date || task.status === "completed") return false;

      const dueDate = new Date(`${task.due_date}T00:00:00`);
      return dueDate < today;
    });
  }

  if (loading) {
    return <div className="workload-page">Loading workload...</div>;
  }

  if (error) {
    return <div className="workload-page">{error}</div>;
  }

  return (
    <div className="workload-page">
      <div className="workload-header">
        <div>
          <h1>Workload Planner</h1>
          <p>Track task assignments and team productivity.</p>
        </div>

        <button onClick={loadWorkload}>Refresh</button>
      </div>

      <div className="workload-summary">
        <div className="workload-stat">
          <h2>{tasks.length}</h2>
          <p>Total Tasks</p>
        </div>

        <div className="workload-stat">
          <h2>{tasks.filter(t => t.status !== "completed").length}</h2>
          <p>Pending Tasks</p>
        </div>

        <div className="workload-stat">
          <h2>{tasks.filter(t => t.status === "completed").length}</h2>
          <p>Completed Tasks</p>
        </div>

        <div className="workload-stat overdue-stat">
          <h2>{getOverdueTasks(tasks).length}</h2>
          <p>Overdue Tasks</p>
        </div>
      </div>

      <div className="workload-calendar">
  <div className="calendar-header">
    <div>
      <h2>Calendar</h2>
      <p>Wedding events, tasks and project deadlines.</p>
    </div>

    <div className="calendar-navigation">
      <button
        type="button"
        onClick={() =>
          setCalendarMonth(
            new Date(calendarYear, calendarMonthIndex - 1, 1)
          )
        }
      >
        ←
      </button>

      <h3>{monthLabel}</h3>

      <button
        type="button"
        onClick={() =>
          setCalendarMonth(
            new Date(calendarYear, calendarMonthIndex + 1, 1)
          )
        }
      >
        →
      </button>
    </div>
  </div>

  <div className="calendar-grid">
    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
      <div className="calendar-weekday" key={day}>
        {day}
      </div>
    ))}

    {calendarDays.map((date, index) => {
      if (!date) {
        return <div className="calendar-empty" key={`empty-${index}`} />;
      }

      const dateKey = formatDateKey(date);
      const dayItems = calendarItems.filter(
        (item) => item.date === dateKey
      );

      const isToday = dateKey === formatDateKey(new Date());
      const isSelected = selectedDate === dateKey;

      return (
        <button
          type="button"
          className={`calendar-day ${isToday ? "today" : ""} ${
            isSelected ? "selected" : ""
          }`}
          key={dateKey}
          onClick={() => setSelectedDate(dateKey)}
        >
          <span className="calendar-day-number">{date.getDate()}</span>

          <span className="calendar-day-indicators">
            {dayItems.slice(0, 3).map((item) => (
              <span
                className={`calendar-dot ${item.type}`}
                key={item.id}
              />
            ))}
          </span>

          {dayItems.length > 0 && (
            <span className="calendar-day-count">
              {dayItems.length} items
            </span>
          )}
        </button>
      );
    })}
  </div>

  <div className="calendar-legend">
    <span><i className="calendar-dot event" /> Shoot Events</span>
    <span><i className="calendar-dot start" /> Project Start</span>
    <span><i className="calendar-dot deadline" /> Delivery Deadline</span>
    <span><i className="calendar-dot task" /> Tasks</span>
  </div>

  {selectedDate && (
    <div className="calendar-selected-day">
      <h3>
        Schedule for{" "}
        {new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      </h3>

      {selectedDayItems.length === 0 ? (
        <p>No events or tasks scheduled for this day.</p>
      ) : (
        selectedDayItems.map((item) => (
          <div className="calendar-item" key={item.id}>
            <div>
              <strong>{item.title}</strong>
              {item.venue && <p>{item.venue}</p>}
            </div>

            <span className={`calendar-item-type ${item.type}`}>
              {item.type === "event"
                ? "Shoot Event"
                : item.type === "deadline"
                ? "Delivery Deadline"
                : item.type === "start"
                ? "Project Start"
                : "Task"}
            </span>
          </div>
        ))
      )}
    </div>
  )}
</div>

      <div className="workload-members">
        <h2>Team Workload</h2>

        {members.map((member) => {
          const memberTasks = getMemberTasks(member.id);
          const completed = memberTasks.filter(
            t => t.status === "completed"
          ).length;
          const pending = memberTasks.length - completed;
          const overdue = getOverdueTasks(memberTasks).length;

          return (
            <div className="workload-member-card" key={member.id}>
              <div className="workload-member-header">
                <div>
                  <h3>{member.name}</h3>
                  <p>{member.role}</p>
                </div>

                <span className="workload-task-count">
                  {memberTasks.length} tasks
                </span>
              </div>

              <div className="workload-progress">
                <div
                  className="workload-progress-fill"
                  style={{
                    width: memberTasks.length
                      ? `${(completed / memberTasks.length) * 100}%`
                      : "0%",
                  }}
                />
              </div>

              <div className="workload-counts">
                <span>Pending: {pending}</span>
                <span>Completed: {completed}</span>
                <span className="overdue-text">Overdue: {overdue}</span>
              </div>

              <div className="workload-task-list">
                {memberTasks.length === 0 ? (
                  <p>No tasks assigned.</p>
                ) : (
                  memberTasks.map((task) => (
                    <div className="workload-task" key={task.id}>
                      <div>
                        <strong>{task.task_name}</strong>
                        <p>
                          {task.project_name || "Project"}
                          {task.event_name ? ` • ${task.event_name}` : ""}
                        </p>
                      </div>

                      <div className="workload-task-details">
                        <span className={`task-status ${task.status}`}>
                          {task.status.replace("_", " ")}
                        </span>
                        <span>
                          Due: {task.due_date || "Not set"}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WorkloadPlanner;
