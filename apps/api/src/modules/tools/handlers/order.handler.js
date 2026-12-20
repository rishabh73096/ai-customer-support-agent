/**
 * Isolated sample order lookup handler.
 * Can be replaced later with a real database or e-commerce API integration.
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
};

function normalizeOrderId(rawId) {
  return String(rawId).trim().replace(/^#/, "").toUpperCase();
}

async function getOrderStatus({ orderId }) {
  const normalized = normalizeOrderId(orderId);
  const record = SAMPLE_ORDERS[normalized];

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
};
