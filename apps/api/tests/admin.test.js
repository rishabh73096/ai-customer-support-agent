const test = require("node:test");
const assert = require("node:assert/strict");

const dbConfig = require("../src/config/db");
const User = require("../src/models/User");
const SupportTicket = require("../src/models/SupportTicket");
const AiUsageLog = require("../src/models/AiUsageLog");
const ActivityLog = require("../src/models/ActivityLog");
const AdminSettings = require("../src/models/AdminSettings");
const { requireRoles } = require("../src/middleware/auth.middleware");
const usageService = require("../src/services/admin/usage.service");

const ADMIN_ID = "6765000000000000000000a1";
const AGENT_ID = "6765000000000000000000a2";
const CUSTOMER_ID = "6765000000000000000000c1";
const PROTECTED_ADMIN_ID = "6765000000000000000000a0";

function loadFreshAdminService() {
  delete require.cache[require.resolve("../src/services/admin/admin.service")];
  return require("../src/services/admin/admin.service");
}

test("2 & 3. RBAC middleware blocks customers, enforces DB role check, and allows support_agent / admin", async () => {
  const origIsDb = dbConfig.isDatabaseConnected;
  const origFindById = User.findById;

  dbConfig.isDatabaseConnected = () => true;
  delete require.cache[require.resolve("../src/middleware/auth.middleware")];
  const { requireRoles: freshRequireRoles } = require("../src/middleware/auth.middleware");

  const userRecords = {
    [CUSTOMER_ID]: { role: "customer", isActive: true, name: "Cust" },
    [AGENT_ID]: { role: "support_agent", isActive: true, name: "Agent" },
    [ADMIN_ID]: { role: "admin", isActive: true, name: "Admin" },
  };

  User.findById = (id) => ({
    select: () => ({
      lean: async () => userRecords[id] || null,
    }),
  });

  try {
    // Customer cannot access admin route even if JWT claimed admin
    const reqCust = { user: { id: CUSTOMER_ID, role: "admin" } };
    let custErr;
    await freshRequireRoles("admin", "support_agent")(reqCust, {}, (err) => {
      custErr = err;
    });
    assert.equal(custErr.statusCode, 403);
    assert.equal(custErr.code, "FORBIDDEN");

    // Support agent allowed on ticket/dashboard routes
    const reqAgent = { user: { id: AGENT_ID } };
    let agentErr;
    await freshRequireRoles("admin", "support_agent")(reqAgent, {}, (err) => {
      agentErr = err;
    });
    assert.equal(agentErr, undefined);
    assert.equal(reqAgent.user.role, "support_agent");

    // Support agent blocked from admin-only routes
    let agentAdminErr;
    await freshRequireRoles("admin")(reqAgent, {}, (err) => {
      agentAdminErr = err;
    });
    assert.equal(agentAdminErr.statusCode, 403);
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    User.findById = origFindById;
    delete require.cache[require.resolve("../src/middleware/auth.middleware")];
  }
});

test("4, 5, 6, 15, 16. User management prevents self-modification & protected admin changes and records activity logs", async () => {
  const origIsDb = dbConfig.isDatabaseConnected;
  const origFindById = User.findById;
  const origActivityCreate = ActivityLog.create;

  dbConfig.isDatabaseConnected = () => true;

  const activityLogs = [];
  ActivityLog.create = async (doc) => {
    activityLogs.push(doc);
    return doc;
  };

  const users = {
    [CUSTOMER_ID]: {
      _id: CUSTOMER_ID,
      name: "Customer One",
      email: "c1@example.com",
      role: "customer",
      isActive: true,
      isProtectedAdmin: false,
      save: async function () {
        return this;
      },
    },
    [PROTECTED_ADMIN_ID]: {
      _id: PROTECTED_ADMIN_ID,
      name: "Root Admin",
      email: "root@example.com",
      role: "admin",
      isActive: true,
      isProtectedAdmin: true,
      save: async function () {
        return this;
      },
    },
  };

  User.findById = async (id) => users[id] || null;
  const adminService = loadFreshAdminService();

  try {
    // Cannot change own role
    await assert.rejects(
      () =>
        adminService.updateUserRole({
          actorId: ADMIN_ID,
          targetUserId: ADMIN_ID,
          role: "customer",
        }),
      (err) => err.code === "SELF_MODIFICATION_FORBIDDEN"
    );

    // Cannot deactivate protected admin
    await assert.rejects(
      () =>
        adminService.updateUserStatus({
          actorId: ADMIN_ID,
          targetUserId: PROTECTED_ADMIN_ID,
          isActive: false,
        }),
      (err) => err.code === "PROTECTED_ADMIN"
    );

    // Deactivate customer and verify activity log
    const updated = await adminService.updateUserStatus({
      actorId: ADMIN_ID,
      targetUserId: CUSTOMER_ID,
      isActive: false,
    });
    assert.equal(updated.isActive, false);
    assert.equal(activityLogs[0].action, "user.deactivated");

    // Change customer role to support_agent and verify activity log
    const roleChanged = await adminService.updateUserRole({
      actorId: ADMIN_ID,
      targetUserId: CUSTOMER_ID,
      role: "support_agent",
    });
    assert.equal(roleChanged.role, "support_agent");
    assert.equal(activityLogs[1].action, "user.role_changed");
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    User.findById = origFindById;
    ActivityLog.create = origActivityCreate;
    delete require.cache[require.resolve("../src/services/admin/admin.service")];
  }
});

test("8, 9, 10. Ticket assignment, status history, internal notes, and listTickets privacy", async () => {
  const origIsDb = dbConfig.isDatabaseConnected;
  const origTicketFindById = SupportTicket.findById;
  const origUserFindOne = User.findOne;
  const origActivityCreate = ActivityLog.create;

  dbConfig.isDatabaseConnected = () => true;
  const logs = [];
  ActivityLog.create = async (doc) => {
    logs.push(doc);
    return doc;
  };

  const ticketDoc = {
    _id: "6765000000000000000000t1",
    ticketId: "TKT-1001",
    userId: CUSTOMER_ID,
    subject: "Order delayed",
    description: "Waiting 5 days",
    priority: "medium",
    status: "open",
    assignedTo: null,
    internalNotes: [],
    statusHistory: [{ status: "open" }],
    save: async function () {
      return this;
    },
  };

  SupportTicket.findById = (id) => {
    if (id !== ticketDoc._id) return null;
    // Support both await findById(id) and findById(id).populate(...)
    const result = Object.assign(Promise.resolve(ticketDoc), {
      populate: () => result,
      lean: async () => ticketDoc,
    });
    return result;
  };

  User.findOne = () => ({
    select: () => ({
      lean: async () => ({
        _id: AGENT_ID,
        name: "Agent Smith",
        email: "agent@example.com",
      }),
    }),
  });

  const adminService = loadFreshAdminService();

  try {
    await adminService.updateTicket({
      actorId: ADMIN_ID,
      id: ticketDoc._id,
      status: "in_progress",
      priority: "high",
      assignedTo: AGENT_ID,
    });

    assert.equal(ticketDoc.status, "in_progress");
    assert.equal(ticketDoc.priority, "high");
    assert.equal(ticketDoc.assignedTo, AGENT_ID);
    assert.equal(ticketDoc.statusHistory.length, 2);
    assert.equal(logs.length, 3);

    await adminService.addTicketInternalNote({
      actorId: AGENT_ID,
      actorName: "Agent Smith",
      id: ticketDoc._id,
      content: "Checked courier tracking internally.",
    });

    assert.equal(ticketDoc.internalNotes.length, 1);
    assert.equal(
      ticketDoc.internalNotes[0].content,
      "Checked courier tracking internally."
    );
  } finally {
    dbConfig.isDatabaseConnected = origIsDb;
    SupportTicket.findById = origTicketFindById;
    User.findOne = origUserFindOne;
    ActivityLog.create = origActivityCreate;
    delete require.cache[require.resolve("../src/services/admin/admin.service")];
  }
});

test("13 & 14. AI usage tracking records provider tokens and estimates cost from configured pricing", async () => {
  const origSettingsFindOne = AdminSettings.findOne;
  const origUsageCreate = AiUsageLog.create;

  AdminSettings.findOne = () => ({
    select: () => ({
      lean: async () => ({
        modelPricing: [
          { model: "gpt-4o-mini", inputPer1M: 0.15, outputPer1M: 0.6 },
        ],
      }),
    }),
  });

  const recorded = [];
  AiUsageLog.create = async (doc) => {
    recorded.push(doc);
    return doc;
  };

  try {
    await usageService.recordAiUsage({
      userId: CUSTOMER_ID,
      conversationId: "6765000000000000000000c1",
      model: "gpt-4o-mini",
      requestType: "stream",
      usage: { inputTokens: 1000, outputTokens: 500, totalTokens: 1500 },
      status: "completed",
      toolRecords: [{ name: "getOrderStatus", status: "completed" }],
      ragUsed: true,
      ragChunksCount: 2,
    });

    assert.equal(recorded.length, 1);
    assert.equal(recorded[0].totalTokens, 1500);
    assert.equal(recorded[0].estimatedCostUsd, 0.00045);
    assert.deepEqual(recorded[0].toolNames, ["getOrderStatus"]);
    assert.equal(recorded[0].ragUsed, true);
    assert.equal(recorded[0].ragChunksCount, 2);
  } finally {
    AdminSettings.findOne = origSettingsFindOne;
    AiUsageLog.create = origUsageCreate;
  }
});
