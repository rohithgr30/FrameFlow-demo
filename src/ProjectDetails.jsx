
import { useEffect, useState } from "react";
import "./ProjectDetails.css";

const API_URL = "http://localhost:3001/api";

function ProjectDetails({ projectId, onBack }) {
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);

  async function loadProject() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/projects/${projectId}`);

      if (!response.ok) {
        throw new Error("Unable to load project details.");
      }

      const data = await response.json();
      setProject(data.project || data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProject();
  }, [projectId]);

  async function updateProgress(deliverableId, quantity) {
    const completed = Number(quantity);

    if (!Number.isInteger(completed) || completed < 0) {
      setError("Enter a valid whole number.");
      return;
    }

    const deliverable = project.deliverables.find(
      (item) => item.id === deliverableId
    );

    if (completed > deliverable.target_quantity) {
      setError("Completed quantity cannot exceed the target.");
      return;
    }

    try {
      setSavingId(deliverableId);
      setError("");

      const response = await fetch(
        `${API_URL}/deliverables/${deliverableId}/progress`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            completed_quantity: completed,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not update progress.");
      }

      await loadProject();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return <div className="details-message">Loading project details...</div>;
  }

  if (error && !project) {
    return (
      <div className="details-message">
        <p>{error}</p>
        <button onClick={onBack}>Go Back</button>
      </div>
    );
  }

  if (!project) return null;

  const photos = project.deliverables.filter(
    (item) => item.kind === "photos"
  );

  const albums = project.deliverables.filter(
    (item) => item.kind === "albums"
  );

  return (
    <div className="project-details">
      <button className="back-btn" onClick={onBack}>
        ← Back to Projects
      </button>

      <div className="details-header">
        <div>
          <span className="details-label">PROJECT DETAILS</span>
          <h1>{project.project_name}</h1>
          <p>Client: {project.client_name}</p>
        </div>

        <span className="details-status">
          {project.status.replace("_", " ")}
        </span>
      </div>

      <div className="details-info-grid">
        <div className="details-info-card">
          <span>Booking Type</span>
          <strong>
            {project.booking_type === "multi_event"
              ? "Multi-event"
              : "Standalone"}
          </strong>
        </div>

        <div className="details-info-card">
          <span>Start Date</span>
          <strong>{project.start_date}</strong>
        </div>

        <div className="details-info-card">
          <span>Delivery Deadline</span>
          <strong>{project.delivery_deadline}</strong>
        </div>
      </div>

      <section className="details-section">
        <h2>Wedding Events</h2>

        <div className="details-event-grid">
          {project.events.map((event) => (
            <div className="details-event-card" key={event.id}>
              <strong>{event.event_name}</strong>
              <span>{event.event_date}</span>
              <span>{event.venue}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="details-section">
        <h2>Editing Progress</h2>
        <p className="details-description">
          Update completed quantities as your editing work progresses.
        </p>

        {error && <div className="details-error">{error}</div>}

        {photos.map((item) => {
          const percentage =
            item.target_quantity > 0
              ? Math.round(
                  (item.completed_quantity / item.target_quantity) * 100
                )
              : 0;

          return (
            <DeliverableCard
              key={item.id}
              item={item}
              percentage={percentage}
              saving={savingId === item.id}
              onSave={updateProgress}
            />
          );
        })}
      </section>

      <section className="details-section">
        <h2>Album Progress</h2>

        {albums.length === 0 && <p>No album deliverables added.</p>}

        {albums.map((item) => {
          const percentage =
            item.target_quantity > 0
              ? Math.round(
                  (item.completed_quantity / item.target_quantity) * 100
                )
              : 0;

          return (
            <DeliverableCard
              key={item.id}
              item={item}
              percentage={percentage}
              saving={savingId === item.id}
              onSave={updateProgress}
            />
          );
        })}
      </section>
    </div>
  );
}

function DeliverableCard({ item, percentage, saving, onSave }) {
  const [quantity, setQuantity] = useState(
    String(item.completed_quantity)
  );

  useEffect(() => {
    setQuantity(String(item.completed_quantity));
  }, [item.completed_quantity]);

  return (
    <div className="deliverable-card">
      <div className="deliverable-heading">
        <strong>{item.name}</strong>
        <span>{percentage}% complete</span>
      </div>

      <div className="details-progress-track">
        <div
          className="details-progress-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="deliverable-controls">
        <div>
          <span className="deliverable-count">
            {item.completed_quantity.toLocaleString("en-IN")} /{" "}
            {item.target_quantity.toLocaleString("en-IN")}
          </span>
          <span className="deliverable-unit">
            {item.kind === "photos" ? " photos edited" : " albums completed"}
          </span>
        </div>

        <div className="progress-update">
          <input
            type="number"
            min="0"
            max={item.target_quantity}
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />

          <button
            disabled={saving}
            onClick={() => onSave(item.id, quantity)}
          >
            {saving ? "Saving..." : "Update"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProjectDetails;
