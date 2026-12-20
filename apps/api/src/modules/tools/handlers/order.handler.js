const { isDatabaseConnected } = require("../../../config/db");
const Order = require("../../../models/Order");

/**
 * Isolated sample order lookup handler.
 * Reads from MongoDB Order collection when connected, with sample fallback.
 */
const SAMPLE_ORDERS = {
  "ORD-4821": {
    orderId: "ORD-4821",
    status: "In Transit",
    trackingNumber: "TRK-9928410-EXP",
    estimatedDelivery: "2026-12-22",
    message:
      "Your package is currently in transit via Express Courier and scheduled for delivery on December 22, 2026.",
  },
  "ORD-1042": {
    orderId: "ORD-1042",
    status: "Delivered",
    trackingNumber: "TRK-7712034-STD",
    estimatedDelivery: "2026-12-15",
    message:
      "Your order was delivered on December 15, 2026 and signed for at the front desk.",
  },
  "ORD-9001": {
    orderId: "ORD-9001",
    status: "Processing",
    trackingNumber: null,
    estimatedDelivery: "2026-12-26",
    message:
      "Your order is being prepared at our fulfillment center. A tracking number will be assigned once it ships.",
  },
  "111": {
    orderId: "111",
    status: "In Transit",
    trackingNumber: "TRK-1110042-EXP",
    estimatedDelivery: "2026-12-23",
    message:
      "Order #111 is in transit via Express Courier and expected to arrive on December 23, 2026.",
  },
  "ORD-1001": {
    orderId: "ORD-1001",
    status: "Delivered",
    trackingNumber: "TRK-1001923-STD",
    estimatedDelivery: "2026-12-10",
    message: "Your order was delivered on December 10, 2026 and left at the porch.",
  },
  "ORD-1002": {
    orderId: "ORD-1002",
    status: "Out for Delivery",
    trackingNumber: "TRK-1002841-EXP",
    estimatedDelivery: "2026-12-20",
    message: "Your package is out for delivery today with your local courier.",
  },
  "ORD-1003": {
    orderId: "ORD-1003",
    status: "Shipped",
    trackingNumber: "TRK-1003712-STD",
    estimatedDelivery: "2026-12-24",
    message: "Your order has shipped from our regional hub and is en route.",
  },
  "ORD-1004": {
    orderId: "ORD-1004",
    status: "Processing",
    trackingNumber: null,
    estimatedDelivery: "2026-12-27",
    message: "Payment is confirmed and your items are queued for packing.",
  },
  "ORD-1005": {
    orderId: "ORD-1005",
    status: "Delayed",
    trackingNumber: "TRK-1005609-STD",
    estimatedDelivery: "2026-12-25",
    message:
      "Your shipment experienced a weather-related carrier delay. Updated delivery is December 25, 2026.",
  },
  "ORD-1006": {
    orderId: "ORD-1006",
    status: "Cancelled",
    trackingNumber: null,
    estimatedDelivery: null,
    message: "This order was cancelled prior to shipment per customer request.",
  },
  "ORD-1007": {
    orderId: "ORD-1007",
    status: "Returned",
    trackingNumber: "TRK-1007418-RET",
    estimatedDelivery: null,
    message: "Your return package was received at our warehouse on December 18, 2026.",
  },
  "ORD-1008": {
    orderId: "ORD-1008",
    status: "Delivered",
    trackingNumber: "TRK-1008520-EXP",
    estimatedDelivery: "2026-12-12",
    message: "Delivered on December 12, 2026 and signed for by the recipient.",
  },
  "ORD-1009": {
    orderId: "ORD-1009",
    status: "In Transit",
    trackingNumber: "TRK-1009331-STD",
    estimatedDelivery: "2026-12-24",
    message: "Your package departed the sorting facility and is moving toward your city.",
  },
  "ORD-1010": {
    orderId: "ORD-1010",
    status: "Out for Delivery",
    trackingNumber: "TRK-1010642-EXP",
    estimatedDelivery: "2026-12-20",
    message: "Out for delivery today. Expected arrival before 8:00 PM.",
  },
  "ORD-1011": {
    orderId: "ORD-1011",
    status: "Shipped",
    trackingNumber: "TRK-1011785-STD",
    estimatedDelivery: "2026-12-26",
    message: "Your order has left our warehouse and carrier tracking is active.",
  },
  "ORD-1012": {
    orderId: "ORD-1012",
    status: "Delivered",
    trackingNumber: "TRK-1012904-STD",
    estimatedDelivery: "2026-12-14",
    message: "Delivered to your mailroom on December 14, 2026.",
  },
  "ORD-1013": {
    orderId: "ORD-1013",
    status: "Processing",
    trackingNumber: null,
    estimatedDelivery: "2026-12-28",
    message: "Your order is being packed and will ship within 1–2 business days.",
  },
  "ORD-1014": {
    orderId: "ORD-1014",
    status: "In Transit",
    trackingNumber: "TRK-1014219-EXP",
    estimatedDelivery: "2026-12-22",
    message: "In transit via Express Courier; scheduled to arrive December 22, 2026.",
  },
  "ORD-1015": {
    orderId: "ORD-1015",
    status: "Delayed",
    trackingNumber: "TRK-1015503-STD",
    estimatedDelivery: "2026-12-27",
    message: "Carrier volume is high; your package is rescheduled for December 27, 2026.",
  },
  "ORD-1016": {
    orderId: "ORD-1016",
    status: "Delivered",
    trackingNumber: "TRK-1016887-EXP",
    estimatedDelivery: "2026-12-17",
    message: "Your package was delivered on December 17, 2026.",
  },
};

function normalizeOrderId(rawId) {
  return String(rawId).trim().replace(/^#/, "").toUpperCase();
}

async function getOrderStatus({ orderId }) {
  const normalized = normalizeOrderId(orderId);
  let record = null;

  if (isDatabaseConnected()) {
    const dbOrder = await Order.findOne({ orderId: normalized }).lean();
    if (dbOrder) {
      record = {
        orderId: dbOrder.orderId,
        status: dbOrder.status,
        trackingNumber: dbOrder.trackingNumber ?? null,
        estimatedDelivery: dbOrder.estimatedDelivery ?? null,
        message: dbOrder.message,
      };
    }
  }

  if (!record) {
    record = SAMPLE_ORDERS[normalized] || null;
  }

  if (!record) {
    return {
      orderId: normalized,
      status: "Not Found",
      trackingNumber: null,
      estimatedDelivery: null,
      message: `No order was found matching ID ${normalized}. Please verify the order number and try again.`,
    };
  }

  return record;
}

module.exports = {
  getOrderStatus,
  SAMPLE_ORDERS,
  normalizeOrderId,
};
