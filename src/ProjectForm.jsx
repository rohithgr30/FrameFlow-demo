
import { useState } from "react";
import "./ProjectForm.css";

const createEvent = () => ({
  event_name: "",
  event_date: "",
  venue: "",
});

function ProjectForm({ onClose, onProjectCreated }) {
  const [form, setForm] = useState({
    project_name: "",
    client_name: "",
    client_phone: "",
    booking_type: "multi_event",
    start_date: "",
    delivery_deadline: "",
    status: "upcoming",
  });

  const [events, setEvents] = useState([createEvent()]);

  const [photoTarget, setPhotoTarget] = useState("3500");
  const [albumTarget, setAlbumTarget] = useState("2");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateField = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateEvent = (index, field, value) => {
    setEvents((previous) =>
      previous.map((event, i) =>
        i === index ? { ...event, [field]: value } : event
      )
    );
  };

  const addEvent = () => {
    setEvents((previous) => [...previous, createEvent()]);
  };

  const removeEvent = (index) => {
    if (events.length === 1) return;

    setEvents((previous) =>
      previous.filter((_, i) => i !== index)
    );
  };

  const handleBookingTypeChange = (type) => {
    updateField("booking_type", type);

    if (type === "standalone") {
      setEvents((previous) => [previous[0]]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.project_name.trim() || !form.client_name.trim()) {
      setError("Please enter the project name and client name.");
      return;
    }

    if (!form.start_date || !form.delivery_deadline) {
      setError("Please select the project dates.");
      return;
    }

    if (form.delivery_deadline < form.start_date) {
      setError("Delivery deadline cannot be before the project start date.");
      return;
    }

    if (
      events.some(
        (event) =>
          !event.event_name.trim() ||
          !event.event_date ||
          !event.venue.trim()
      )
    ) {
      setError("Please complete all event details.");
      return;
    }

    if (
      events.some(
        (event) =>
          event.event_date < form.start_date ||
          event.event_date > form.delivery_deadline
      )
    ) {
      setError("Event dates must fall within the project dates.");
      return;
    }

    const photoQuantity = Number(photoTarget);
    const albumQuantity = Number(albumTarget);

    if (
      !Number.isInteger(photoQuantity) ||
      photoQuantity < 0 ||
      !Number.isInteger(albumQuantity) ||
      albumQuantity < 0
    ) {
      setError("Photo and album targets must be whole numbers, zero or greater.");
      return;
    }

    const payload = {
      ...form,
      events,
      deliverables: [
        {
          kind: "photos",
          name: "Photo Editing",
          target_quantity: photoQuantity,
          completed_quantity: 0,
          due_date: form.delivery_deadline,
        },
        {
          kind: "albums",
          name: "Wedding Albums",
          target_quantity: albumQuantity,
          completed_quantity: 0,
          due_date: form.delivery_deadline,
        },
      ],
    };

    try {
      setLoading(true);

      const response = await fetch(
        "http://localhost:3001/api/projects",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not create project.");
      }

      onProjectCreated();
      onClose();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-overlay">
      <div className="project-form-modal">
        <div className="form-header">
          <div>
            <h2>Create New Project</h2>
            <p>Add a client booking and organize its events.</p>
          </div>

          <button
  className="primary-btn"
  onClick={() => setShowForm(true)}
>
  + New Project
</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-section">
            <h3>Project Information</h3>

            <div className="form-grid">
              <label>
                Project Name *
                <input
                  value={form.project_name}
                  onChange={(e) =>
                    updateField("project_name", e.target.value)
                  }
                  placeholder="Rahul & Priya Wedding"
                />
              </label>

              <label>
                Client Name *
                <input
                  value={form.client_name}
                  onChange={(e) =>
                    updateField("client_name", e.target.value)
                  }
                  placeholder="Rahul and Priya"
                />
              </label>

              <label>
                Client Phone
                <input
                  type="tel"
                  value={form.client_phone}
                  onChange={(e) =>
                    updateField("client_phone", e.target.value)
                  }
                  placeholder="Phone number"
                />
              </label>

              <label>
                Booking Type *
                <select
                  value={form.booking_type}
                  onChange={(e) =>
                    handleBookingTypeChange(e.target.value)
                  }
                >
                  <option value="multi_event">Multi-event booking</option>
                  <option value="standalone">Standalone event</option>
                </select>
              </label>

              <label>
                Project Start Date *
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) =>
                    updateField("start_date", e.target.value)
                  }
                />
              </label>

              <label>
                Delivery Deadline *
                <input
                  type="date"
                  value={form.delivery_deadline}
                  onChange={(e) =>
                    updateField("delivery_deadline", e.target.value)
                  }
                />
              </label>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-heading">
              <div>
                <h3>Wedding Events</h3>
                <p>Add all the events included in this booking.</p>
              </div>

              {form.booking_type === "multi_event" && (
                <button
                  type="button"
                  className="add-event-btn"
                  onClick={addEvent}
                >
                  + Add Event
                </button>
              )}
            </div>

            {events.map((event, index) => (
              <div className="event-card" key={index}>
                <div className="event-card-heading">
                  <strong>Event {index + 1}</strong>

                  {events.length > 1 && (
                    <button
                      type="button"
                      className="remove-event-btn"
                      onClick={() => removeEvent(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="form-grid">
                  <label>
                    Event Name *
                    <input
                      value={event.event_name}
                      onChange={(e) =>
                        updateEvent(index, "event_name", e.target.value)
                      }
                      placeholder="Haldi / Wedding / Reception"
                    />
                  </label>

                  <label>
                    Event Date *
                    <input
                      type="date"
                      value={event.event_date}
                      onChange={(e) =>
                        updateEvent(index, "event_date", e.target.value)
                      }
                    />
                  </label>

                  <label className="full-width">
                    Venue *
                    <input
                      value={event.venue}
                      onChange={(e) =>
                        updateEvent(index, "venue", e.target.value)
                      }
                      placeholder="Venue and location"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="form-section">
            <h3>Deliverables</h3>

            <div className="form-grid">
              <label>
                Target Photos *
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={photoTarget}
                  onChange={(e) => setPhotoTarget(e.target.value)}
                />
              </label>

              <label>
                Number of Albums *
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={albumTarget}
                  onChange={(e) => setAlbumTarget(e.target.value)}
                />
              </label>
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <div className="form-actions">
            <button
              type="button"
              className="cancel-btn"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-btn"
              disabled={loading}
            >
              {loading ? "Saving Project..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ProjectForm;
