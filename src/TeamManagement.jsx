
import { useEffect, useState } from "react";
import "./TeamManagement.css";

const API = "http://localhost:3001/api";

function TeamManagement() {
  const [members, setMembers] = useState([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState("Photo Editor");
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");

  async function loadMembers() {
    try {
      const response = await fetch(`${API}/team-members`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Failed to load team");

      setMembers(data.members || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMembers();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim() || !role.trim()) {
      setMessage("Please enter a name and role.");
      return;
    }

    try {
      const url = editingId
        ? `${API}/team-members/${editingId}`
        : `${API}/team-members`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), role: role.trim() }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Unable to save member");

      setName("");
      setRole("Photo Editor");
      setEditingId(null);
      setMessage(editingId ? "Team member updated!" : "Team member added!");

      await loadMembers();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function startEdit(member) {
    setEditingId(member.id);
    setName(member.name);
    setRole(member.role);
    setMessage("");
  }

  async function deleteMember(id) {
    if (!window.confirm("Are you sure you want to remove this team member?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/team-members/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Unable to delete member");

      setMessage("Team member removed.");
      await loadMembers();
    } catch (error) {
      setMessage(error.message);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setName("");
    setRole("Photo Editor");
  }

  return (
    <div className="team-page">
      <div className="team-header">
        <div>
          <h1>Team Management</h1>
          <p>Manage yourself and the helpers working on your projects.</p>
        </div>
      </div>

      <div className="team-form-card">
        <h2>{editingId ? "Edit Team Member" : "Add Team Member"}</h2>

        <form onSubmit={handleSubmit}>
          <div className="team-form-fields">
            <input
              type="text"
              placeholder="Enter member name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="Photo Editor">Photo Editor</option>
              <option value="Photographer">Photographer</option>
              <option value="Album Designer">Album Designer</option>
              <option value="Assistant">Assistant</option>
              <option value="Other">Other</option>
            </select>

            <button type="submit">
              {editingId ? "Update Member" : "Add Member"}
            </button>

            {editingId && (
              <button type="button" className="cancel-button" onClick={cancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && <p className="team-message">{message}</p>}
      </div>

      <div className="team-members-card">
        <h2>Team Members ({members.length})</h2>

        {loading ? (
          <p>Loading team members...</p>
        ) : members.length === 0 ? (
          <p>No team members found.</p>
        ) : (
          <div className="team-members-list">
            {members.map((member) => (
              <div className="team-member-row" key={member.id}>
                <div className="member-avatar">
                  {member.name.charAt(0).toUpperCase()}
                </div>

                <div className="member-info">
                  <h3>{member.name}</h3>
                  <p>{member.role}</p>
                </div>

                {member.is_owner === 1 ? (
                  <span className="owner-label">Owner</span>
                ) : (
                  <div className="member-actions">
                    <button onClick={() => startEdit(member)}>Edit</button>
                    <button
                      className="delete-button"
                      onClick={() => deleteMember(member.id)}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default TeamManagement;
