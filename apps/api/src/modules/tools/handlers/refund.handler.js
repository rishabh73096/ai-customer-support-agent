/**
 * Centralized refund policy configuration.
 * Never fabricates refund approval or claims a refund has been processed.
 */
const REFUND_POLICY = {
  refundWindow: "30 days from delivery date",
  eligibility:
    "Items must be unused, in original packaging, and accompanied by proof of purchase. Digital subscriptions and final-sale items are non-refundable unless defective.",
  processingTime: "5–7 business days to the original payment method after inspection",
  policyDetails:
    "Return shipping is free for defective or incorrect items. For standard returns, a prepaid label can be requested from your order details page. Refunds are reviewed by our billing team and are not approved automatically via chat.",
};

async function getRefundPolicy({ orderId } = {}) {
  return {
    ...(orderId ? { orderId: String(orderId).trim().replace(/^#/, "").toUpperCase() } : {}),
    ...REFUND_POLICY,
  };
}

module.exports = {
  getRefundPolicy,
};
