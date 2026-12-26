const { describe, it, mock, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const { getPlanConfig, listPlanConfigs } = require("../src/config/plans");
const Workspace = require("../src/models/Workspace");
const User = require("../src/models/User");
const PaymentRequest = require("../src/models/PaymentRequest");
const workspaceService = require("../src/services/workspace.service");

describe("Plan Configuration", () => {
  it("returns free, starter, and pro plans with expected limits", () => {
    const all = listPlanConfigs();
    assert.equal(all.length, 3);
    assert.equal(getPlanConfig("free").limits.maxSeats, 1);
    assert.equal(getPlanConfig("free").limits.customBranding, false);
    assert.equal(getPlanConfig("starter").limits.maxSeats, 3);
    assert.equal(getPlanConfig("starter").limits.customBranding, true);
    assert.equal(getPlanConfig("pro").limits.maxDocuments, 150);
    assert.equal(getPlanConfig("unknown_plan").id, "free");
  });
});

describe("Workspace, QR Billing & Seat Management", () => {
  const ownerId = new mongoose.Types.ObjectId().toString();
  const memberUserId = new mongoose.Types.ObjectId().toString();
  const origReadyDescriptor = Object.getOwnPropertyDescriptor(
    mongoose.connection,
    "readyState"
  );

  beforeEach(() => {
    Object.defineProperty(mongoose.connection, "readyState", {
      configurable: true,
      get: () => 1,
    });
  });

  afterEach(() => {
    mock.restoreAll();
    if (origReadyDescriptor) {
      Object.defineProperty(
        mongoose.connection,
        "readyState",
        origReadyDescriptor
      );
    }
  });

  it("resolves shared workspace for an active invited team member", async () => {
    const sharedWorkspace = {
      _id: new mongoose.Types.ObjectId(),
      ownerId,
      plan: "starter",
      members: [{ userId: memberUserId, email: "agent@test.com", role: "support_agent", status: "active" }],
    };

    mock.method(Workspace, "findOne", async (query) => {
      if (query.ownerId === memberUserId) return null;
      if (query.members) return sharedWorkspace;
      return null;
    });

    const ctx = await workspaceService.resolveWorkspaceContext(memberUserId);
    assert.equal(ctx.isOwner, false);
    assert.equal(ctx.ownerId, ownerId);
    assert.equal(ctx.memberRole, "support_agent");
  });

  it("blocks non-owner team members from owner-only widget updates", async () => {
    const sharedWorkspace = {
      _id: new mongoose.Types.ObjectId(),
      ownerId,
      plan: "starter",
      members: [{ userId: memberUserId, email: "agent@test.com", role: "support_agent", status: "active" }],
    };

    mock.method(Workspace, "findOne", async (query) => {
      if (query.ownerId === memberUserId) return null;
      if (query.members) return sharedWorkspace;
      return null;
    });

    await assert.rejects(
      () => workspaceService.updateWorkspaceWidget(memberUserId, { enabled: false }),
      (err) => err.code === "WORKSPACE_OWNER_REQUIRED" && err.statusCode === 403
    );
  });

  it("generates QR payment request and blocks duplicate pending verification", async () => {
    const workspace = {
      _id: new mongoose.Types.ObjectId(),
      ownerId,
      plan: "free",
      subscriptionStatus: "active",
      members: [],
    };

    mock.method(Workspace, "findOne", async () => workspace);
    mock.method(PaymentRequest, "findOne", () => ({
      lean: async () => null,
    }));
    mock.method(PaymentRequest, "updateMany", async () => ({ modifiedCount: 0 }));
    mock.method(PaymentRequest, "create", async (doc) => ({
      ...doc,
      _id: new mongoose.Types.ObjectId(),
      toObject() {
        return this;
      },
    }));

    const result = await workspaceService.createQrPaymentRequest({
      userId: ownerId,
      planId: "starter",
    });

    assert.ok(result.payment.referenceId.startsWith("PAY-"));
    assert.equal(result.payment.amountInr, 1499);
    assert.ok(result.qrCodeDataUrl.startsWith("data:image/png;base64,"));

    // Now simulate an existing pending_verification payment
    mock.method(PaymentRequest, "findOne", () => ({
      lean: async () => ({ referenceId: "PAY-12345678", utrNumber: "412345678901" }),
    }));

    await assert.rejects(
      () =>
        workspaceService.createQrPaymentRequest({
          userId: ownerId,
          planId: "pro",
        }),
      (err) => err.code === "PENDING_VERIFICATION_EXISTS" && err.statusCode === 409
    );
  });

  it("rejects invalid UTR and duplicate UTR submissions", async () => {
    await assert.rejects(
      () =>
        workspaceService.submitQrPaymentUtr({
          userId: ownerId,
          referenceId: "PAY-1111",
          utrNumber: "123",
        }),
      (err) => err.code === "INVALID_UTR" && err.statusCode === 400
    );

    mock.method(PaymentRequest, "findOne", (query) => {
      if (query.utrNumber) {
        return { lean: async () => ({ _id: new mongoose.Types.ObjectId() }) };
      }
      return {
        _id: new mongoose.Types.ObjectId(),
        status: "awaiting_payment",
      };
    });

    await assert.rejects(
      () =>
        workspaceService.submitQrPaymentUtr({
          userId: ownerId,
          referenceId: "PAY-1111",
          utrNumber: "412345678901",
        }),
      (err) => err.code === "DUPLICATE_UTR" && err.statusCode === 409
    );
  });

  it("enforces seat limits, blocks self/duplicate invites, and blocks unsafe downgrade", async () => {
    const workspace = {
      _id: new mongoose.Types.ObjectId(),
      ownerId,
      plan: "free",
      members: [],
      seatsUsed: 1,
      save: async () => {},
    };

    mock.method(Workspace, "findOne", async () => workspace);
    mock.method(User, "findById", () => ({
      select: () => ({ lean: async () => ({ email: "owner@test.com" }) }),
    }));

    // Self-invite blocked
    await assert.rejects(
      () => workspaceService.inviteMember({ userId: ownerId, email: "owner@test.com" }),
      (err) => err.code === "CANNOT_INVITE_SELF"
    );

    // Seat limit reached on Free plan (maxSeats = 1)
    await assert.rejects(
      () => workspaceService.inviteMember({ userId: ownerId, email: "new@test.com" }),
      (err) => err.code === "PLAN_LIMIT_EXCEEDED" && err.statusCode === 403
    );

    // Duplicate invite blocked on Starter plan
    workspace.plan = "starter";
    workspace.members = [{ email: "dup@test.com", status: "pending" }];
    await assert.rejects(
      () => workspaceService.inviteMember({ userId: ownerId, email: "dup@test.com" }),
      (err) => err.code === "DUPLICATE_INVITE" && err.statusCode === 409
    );

    // Downgrade to Free blocked while extra seat exists
    await assert.rejects(
      () => workspaceService.downgradeToFree(ownerId),
      (err) => err.code === "SEATS_EXCEED_FREE_LIMIT" && err.statusCode === 400
    );
  });
});
