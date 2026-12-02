
function isValidDate(value) {
  if (!value || typeof value !== "string") return false;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function groupScheduleRows(rows) {
  const projects = new Map();
  const errors = [];
  const warnings = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2;

    const projectName = String(row["Project Name"] || "").trim();
    const clientName = String(row["Client Name"] || "").trim();
    const bookingType = String(row["Booking Type"] || "")
      .trim()
      .toLowerCase();

    const projectStartDate = String(
      row["Project Start Date"] || ""
    ).trim();

    const deliveryDeadline = String(
      row["Delivery Deadline"] || ""
    ).trim();

    const eventName = String(row["Event Name"] || "").trim();
    const eventDate = String(row["Event Date"] || "").trim();
    const venue = String(row["Venue"] || "").trim();

    const photoTarget = Number(row["Photo Target"] || 0);
    const albumTarget = Number(row["Album Target"] || 0);

    // Required field validation
    if (!projectName) {
      errors.push(`Row ${rowNumber}: Project Name is missing.`);
      return;
    }

    if (!clientName) {
      errors.push(`Row ${rowNumber}: Client Name is missing.`);
      return;
    }

    if (!["multi_event", "standalone"].includes(bookingType)) {
      errors.push(`Row ${rowNumber}: Invalid Booking Type.`);
      return;
    }

    if (!isValidDate(projectStartDate)) {
      errors.push(`Row ${rowNumber}: Invalid Project Start Date.`);
      return;
    }

    if (!isValidDate(deliveryDeadline)) {
      errors.push(`Row ${rowNumber}: Invalid Delivery Deadline.`);
      return;
    }

    if (!eventName) {
      errors.push(`Row ${rowNumber}: Event Name is missing.`);
      return;
    }

    if (!isValidDate(eventDate)) {
      errors.push(`Row ${rowNumber}: Invalid Event Date.`);
      return;
    }

    if (!venue) {
      warnings.push(`Row ${rowNumber}: Event venue is missing.`);
    }

    if (
      !Number.isSafeInteger(photoTarget) ||
      photoTarget < 0 ||
      !Number.isSafeInteger(albumTarget) ||
      albumTarget < 0
    ) {
      errors.push(`Row ${rowNumber}: Invalid photo or album target.`);
      return;
    }

    if (deliveryDeadline < projectStartDate) {
      errors.push(`Row ${rowNumber}: Delivery deadline is before project start date.`);
      return;
    }

    if (eventDate < projectStartDate || eventDate > deliveryDeadline) {
      warnings.push(`Row ${rowNumber}: Event date is outside the project date range.`);
    }

    // Group rows by project name
    const projectKey = projectName.toLowerCase();

    if (!projects.has(projectKey)) {
      projects.set(projectKey, {
        projectName,
        clientName,
        clientPhone: String(row["Client Phone"] || "").trim(),
        bookingType,
        projectStartDate,
        deliveryDeadline,
        photoTarget,
        albumTarget,
        events: []
      });
    }

    const project = projects.get(projectKey);

    // Check whether project details conflict between rows
    if (
      project.clientName !== clientName ||
      project.bookingType !== bookingType ||
      project.projectStartDate !== projectStartDate ||
      project.deliveryDeadline !== deliveryDeadline ||
      project.photoTarget !== photoTarget ||
      project.albumTarget !== albumTarget
    ) {
      errors.push(
        `Row ${rowNumber}: Project details conflict with another row for "${projectName}".`
      );
      return;
    }

    if (
      project.clientPhone &&
      row["Client Phone"] &&
      project.clientPhone !== String(row["Client Phone"]).trim()
    ) {
      warnings.push(
        `Row ${rowNumber}: Client phone number differs from another row.`
      );
    }

    // Avoid duplicate events within the same project
    const duplicateEvent = project.events.some(event =>
      event.eventName.toLowerCase() === eventName.toLowerCase() &&
      event.eventDate === eventDate &&
      event.venue.toLowerCase() === venue.toLowerCase()
    );

    if (duplicateEvent) {
      warnings.push(
        `Row ${rowNumber}: Possible duplicate event "${eventName}".`
      );
      return;
    }

    project.events.push({
      eventName,
      eventDate,
      venue
    });
  });

  return {
    projects: Array.from(projects.values()),
    errors,
    warnings,
    totalProjects: projects.size,
    totalEvents: Array.from(projects.values()).reduce(
      (total, project) => total + project.events.length,
      0
    )
  };
}

export { groupScheduleRows };
