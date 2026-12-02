
import React, { useState } from "react";
import "./ScheduleImport.css";

const API_URL = "http://localhost:3001/api";

function ScheduleImport() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [selectedProjects, setSelectedProjects] = useState([]);
  const [importing, setImporting] = useState(false);
const [importMessage, setImportMessage] = useState("");

  async function handleUpload() {
    if (!file) {
      setError("Please select an Excel or CSV file.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("schedule", file);

      const response = await fetch(`${API_URL}/import-schedule`, {
        method: "POST",
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed.");
      }

      setResult(data);

setSelectedProjects(
  (data.groupedData?.projects || [])
    .filter(project => !project.isDuplicate)
    .map(project => `${project.projectName}::${project.clientName}`)
);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }


async function handleImportSelected() {
  if (!result?.groupedData) {
    setError("No grouped project data available.");
    return;
  }

  const projectsToImport = result.groupedData.projects.filter(
    project =>
      selectedProjects.includes(
        `${project.projectName}::${project.clientName}`
      ) && !project.isDuplicate
  );

  if (projectsToImport.length === 0) {
    setError("Please select at least one new project.");
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to import ${projectsToImport.length} project(s) into FrameFlow?`
  );

  if (!confirmed) return;

  setImporting(true);
  setError("");
  setImportMessage("");

  try {
    const response = await fetch(
      `${API_URL}/import-schedule/confirm`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          projects: projectsToImport
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Project import failed.");
    }

    setImportMessage(
      `Successfully imported ${data.totalImported} project(s)!`
    );

    setSelectedProjects([]);

  } catch (err) {
    setError(err.message);
  } finally {
    setImporting(false);
  }
}


  return (
    <div className="schedule-import">
      <div className="import-header">
        <h2>Import Wedding Schedule</h2>
        <p>
          Upload an Excel or CSV schedule to prepare your
          wedding projects for import.
        </p>
      </div>

      <div className="import-upload-box">
        <h3>Select Schedule File</h3>

        <input
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={(e) => {
            setFile(e.target.files[0] || null);
            setResult(null);
            setError("");
          }}
        />

        {file && (
          <p className="selected-file">
            Selected: {file.name}
          </p>
        )}

        <button
          className="primary-button"
          onClick={handleUpload}
          disabled={loading || !file}
        >
          {loading ? "Uploading..." : "Upload and Preview"}
        </button>

        {error && (
          <p className="import-error">{error}</p>
        )}
      </div>

      {result && (
        <div className="import-results">
          <h3>Schedule Read Successfully!</h3>

          <div className="import-summary">
            <div>
              <strong>{result.totalRows}</strong>
              <span>Schedule Rows</span>
            </div>

            <div>
              <strong>{result.columns.length}</strong>
              <span>Columns</span>
            </div>
          </div>

          <h4>File: {result.fileName}</h4>
          <p>Worksheet: {result.sheetName}</p>

          {/* Grouped Project Preview */}
          {result.groupedData && (
            <div className="grouped-results">
              <h3>Grouped Project Preview</h3>

              <p>
  Selected projects: {selectedProjects.length} of{" "}
  {result.groupedData.projects.filter(
    project => !project.isDuplicate
  ).length}
</p>

              <div className="import-summary">
                <div>
                  <strong>{result.groupedData.totalProjects}</strong>
                  <span>Projects Found</span>
                </div>

                <div>
                  <strong>{result.groupedData.totalEvents}</strong>
                  <span>Events Found</span>
                </div>

                <div>
                  <strong>{result.groupedData.errors.length}</strong>
                  <span>Errors</span>
                </div>

                <div>
                  <strong>{result.groupedData.warnings.length}</strong>
                  <span>Warnings</span>
                </div>
              </div>

              {result.groupedData.projects.map((project, index) => (
                <div className="import-project-card" key={index}>
  <label>
    <input
      type="checkbox"
      checked={selectedProjects.includes(
        `${project.projectName}::${project.clientName}`
      )}
      disabled={project.isDuplicate}
      onChange={(e) => {
        const projectKey =
          `${project.projectName}::${project.clientName}`;

        setSelectedProjects(current =>
          e.target.checked
            ? [...current, projectKey]
            : current.filter(item => item !== projectKey)
        );
      }}
    />

    Select this project
  </label>

  <h4>{project.projectName}</h4>

                  <p>Client: {project.clientName}</p>
                  <p>Booking Type: {project.bookingType}</p>
                  <p>Start Date: {project.projectStartDate}</p>
                  <p>Delivery Deadline: {project.deliveryDeadline}</p>

                  <h5>Events ({project.events.length})</h5>

                  {project.events.map((event, eventIndex) => (
                    <p key={eventIndex}>
                      {event.eventName} — {event.eventDate} — {event.venue}
                    </p>
                  ))}

                </div>
              ))}

              {result.groupedData.errors.map((item, index) => (
                <p className="import-error" key={index}>{item}</p>
              ))}

              {result.groupedData.warnings.map((item, index) => (
                <p key={index}>{item}</p>
              ))}
            </div>
          )}

          {!result.groupedData && (
            <p className="import-error">
              Grouped project data was not returned by the server.
            </p>
          )}
          <button
  className="primary-button"
  onClick={handleImportSelected}
  disabled={importing || selectedProjects.length === 0}
>
  {importing ? "Importing..." : `Import Selected Projects (${selectedProjects.length})`}
</button>

{importMessage && (
  <p style={{ color: "#4caf50", marginTop: "12px" }}>
    {importMessage}
  </p>
)}

          {/* Original Excel Preview */}
          <h3>Original Excel Data</h3>

          <div className="import-table-wrapper">
            <table className="import-table">
              <thead>
                <tr>
                  {result.columns.map((column) => (
                    <th key={column}>{column}</th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {result.rows.map((row, index) => (
                  <tr key={index}>
                    {result.columns.map((column) => (
                      <td key={column}>{row[column]}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default ScheduleImport;
