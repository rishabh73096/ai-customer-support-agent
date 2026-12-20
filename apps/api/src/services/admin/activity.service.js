const ActivityLog = require("../../models/ActivityLog");

/**
 * Append-only audit log writer. Failures are logged without breaking primary operations.
 */
async function recordActivity({
  actorId,
  action,
  targetType,
  targetId,
  metadata = {},
}) {
  try {
    await ActivityLog.create({
      actorId,
      action,
      targetType,
      targetId: String(targetId),
      metadata,
    });
  } catch (err) {
    console.error("Failed to write activity log:", err?.message || err);
  }
}

module.exports = {
  recordActivity,
};
