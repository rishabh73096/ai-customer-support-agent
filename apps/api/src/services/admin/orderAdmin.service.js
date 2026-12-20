const path = require("path");
const { Readable } = require("stream");
const ExcelJS = require("exceljs");
const { isDatabaseConnected } = require("../../config/db");
const Order = require("../../models/Order");
const ActivityLog = require("../../models/ActivityLog");
const ApiError = require("../../utils/ApiError");
const {
  SAMPLE_ORDERS,
  normalizeOrderId,
} = require("../../modules/tools/handlers/order.handler");

function assertDatabaseReady() {
  if (!isDatabaseConnected()) {
    throw new ApiError(
      503,
      "Database service is currently unavailable.",
      "DATABASE_UNAVAILABLE"
    );
  }
}

function sanitizeRegex(input = "") {
  return String(input).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeHeaderKey(raw = "") {
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function cellToString(val) {
  if (val === null || val === undefined) return "";
  if (val instanceof Date) {
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === "object") {
    if (typeof val.text === "string") return val.text.trim();
    if (Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text || "").join("").trim();
    }
    if (val.result !== undefined && val.result !== null) {
      return String(val.result).trim();
    }
  }
  return String(val).trim();
}

async function ensureSampleOrdersSeeded() {
  const count = await Order.estimatedDocumentCount();
  if (count > 0) return;

  const docs = Object.values(SAMPLE_ORDERS).map((item) => ({
    orderId: normalizeOrderId(item.orderId),
    status: item.status,
    trackingNumber: item.trackingNumber || null,
    estimatedDelivery: item.estimatedDelivery || null,
    message: item.message,
    source: "seed",
  }));

  await Order.insertMany(docs, { ordered: false }).catch((err) => {
    if (err?.code !== 11000) throw err;
  });
}

async function listOrders(query = {}) {
  assertDatabaseReady();
  await ensureSampleOrdersSeeded();

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const filter = {};
  if (query.status) {
    filter.status = String(query.status).trim();
  }
  if (query.search) {
    const regex = new RegExp(sanitizeRegex(String(query.search).trim()), "i");
    filter.$or = [
      { orderId: regex },
      { trackingNumber: regex },
      { customerName: regex },
      { customerEmail: regex },
      { message: regex },
    ];
  }

  const [items, total, statusCountsRaw] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, orderId: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
    Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    items,
    statusBreakdown: statusCountsRaw.map((s) => ({
      label: s._id || "Unknown",
      value: s.count,
    })),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

async function importOrdersFromSpreadsheet({ actorId, buffer, originalName }) {
  assertDatabaseReady();
  await ensureSampleOrdersSeeded();

  if (!buffer || buffer.length === 0) {
    throw new ApiError(400, "Uploaded spreadsheet is empty.", "EMPTY_FILE");
  }

  const ext = path.extname(originalName || "").toLowerCase();
  const workbook = new ExcelJS.Workbook();

  try {
    if (ext === ".csv") {
      await workbook.csv.read(Readable.from(buffer));
    } else {
      await workbook.xlsx.load(buffer);
    }
  } catch {
    throw new ApiError(
      400,
      "Could not parse spreadsheet. Please upload a valid .xlsx or .csv file.",
      "INVALID_SPREADSHEET"
    );
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 2) {
    throw new ApiError(
      400,
      "Spreadsheet must contain a header row and at least one order row.",
      "EMPTY_SPREADSHEET"
    );
  }

  const headerRow = worksheet.getRow(1);
  const colMap = {};
  headerRow.eachCell((cell, colNumber) => {
    const key = normalizeHeaderKey(cellToString(cell.value));
    if (key) colMap[colNumber] = key;
  });

  const findCol = (...aliases) => {
    for (const [col, key] of Object.entries(colMap)) {
      if (aliases.includes(key)) return Number(col);
    }
    return null;
  };

  const orderIdCol = findCol("orderid", "order", "id", "ordernumber", "orderno");
  if (!orderIdCol) {
    throw new ApiError(
      400,
      "Spreadsheet must include an 'orderId' column.",
      "MISSING_ORDER_ID_COLUMN"
    );
  }

  const statusCol = findCol("status", "orderstatus");
  const trackingCol = findCol("trackingnumber", "tracking", "trackingno", "trackingid");
  const deliveryCol = findCol(
    "estimateddelivery",
    "deliverydate",
    "eta",
    "delivery"
  );
  const messageCol = findCol("message", "details", "description", "notes", "note");
  const nameCol = findCol("customername", "customer", "name");
  const emailCol = findCol("customeremail", "email");

  const parsedRows = [];
  const seenInFile = new Set();
  const skippedOrderIds = [];
  let totalRows = 0;
  let invalidRowsCount = 0;

  for (let r = 2; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    if (!row || row.cellCount === 0) continue;

    const rawId = cellToString(row.getCell(orderIdCol).value);
    const statusVal = statusCol ? cellToString(row.getCell(statusCol).value) : "";

    if (!rawId && !statusVal) continue;
    totalRows += 1;

    const normalizedId = normalizeOrderId(rawId);
    if (!normalizedId) {
      invalidRowsCount += 1;
      continue;
    }

    if (seenInFile.has(normalizedId)) {
      skippedOrderIds.push(normalizedId);
      continue;
    }
    seenInFile.add(normalizedId);

    const status = statusVal || "Processing";
    const trackingNumber = trackingCol
      ? cellToString(row.getCell(trackingCol).value) || null
      : null;
    const estimatedDelivery = deliveryCol
      ? cellToString(row.getCell(deliveryCol).value) || null
      : null;
    const message =
      (messageCol ? cellToString(row.getCell(messageCol).value) : "") ||
      `Order ${normalizedId} status is ${status}.`;
    const customerName = nameCol
      ? cellToString(row.getCell(nameCol).value) || null
      : null;
    const customerEmail = emailCol
      ? cellToString(row.getCell(emailCol).value) || null
      : null;

    parsedRows.push({
      orderId: normalizedId,
      status,
      trackingNumber,
      estimatedDelivery,
      message,
      customerName,
      customerEmail,
      source: "excel",
    });
  }

  if (parsedRows.length === 0 && skippedOrderIds.length === 0) {
    throw new ApiError(
      400,
      "No valid order rows found in the uploaded spreadsheet.",
      "NO_VALID_ROWS"
    );
  }

  const candidateIds = parsedRows.map((item) => item.orderId);
  const existingDocs = await Order.find({ orderId: { $in: candidateIds } })
    .select("orderId")
    .lean();
  const existingSet = new Set(existingDocs.map((d) => d.orderId));

  const toInsert = [];
  for (const item of parsedRows) {
    if (existingSet.has(item.orderId)) {
      skippedOrderIds.push(item.orderId);
    } else {
      toInsert.push(item);
    }
  }

  let insertedCount = 0;
  if (toInsert.length > 0) {
    const inserted = await Order.insertMany(toInsert, { ordered: false });
    insertedCount = inserted.length;
  }

  await ActivityLog.create({
    actorId,
    action: "orders.imported",
    targetType: "order",
    targetId: originalName || "spreadsheet",
    metadata: {
      totalRows,
      insertedCount,
      skippedDuplicatesCount: skippedOrderIds.length,
      invalidRowsCount,
    },
  }).catch(() => {});

  return {
    totalRows,
    insertedCount,
    skippedDuplicatesCount: skippedOrderIds.length,
    invalidRowsCount,
    skippedOrderIds: skippedOrderIds.slice(0, 25),
  };
}

async function deleteOrder({ actorId, id }) {
  assertDatabaseReady();
  const order = await Order.findByIdAndDelete(id).lean();
  if (!order) {
    throw new ApiError(404, "Order not found.", "ORDER_NOT_FOUND");
  }

  await ActivityLog.create({
    actorId,
    action: "order.deleted",
    targetType: "order",
    targetId: order.orderId,
    metadata: { status: order.status },
  }).catch(() => {});

  return { deletedId: String(order._id), orderId: order.orderId };
}

module.exports = {
  ensureSampleOrdersSeeded,
  listOrders,
  importOrdersFromSpreadsheet,
  deleteOrder,
};
