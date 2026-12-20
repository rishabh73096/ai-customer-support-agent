export const SAMPLE_CONVERSATIONS = [
  {
    id: "conv-1",
    title: "Order #ORD-4821 shipping status",
    messages: [
      {
        id: "m-1",
        role: "user",
        content: "Hi, can you check the shipping status for my order #ORD-4821?",
        timestamp: "10:14 AM",
      },
      {
        id: "m-2",
        role: "assistant",
        content:
          "Your order #ORD-4821 was shipped yesterday via Express Courier and is currently in transit. The estimated delivery date is December 22.",
        timestamp: "10:14 AM",
      },
      {
        id: "m-3",
        role: "user",
        content: "Great, can I update the delivery instructions to leave it at the front desk?",
        timestamp: "10:15 AM",
      },
      {
        id: "m-4",
        role: "assistant",
        content:
          "Yes, I have added a note to leave the package at the front desk. You will also receive an SMS notification once it is delivered.",
        timestamp: "10:15 AM",
      },
    ],
  },
  {
    id: "conv-2",
    title: "Invoice copy for November",
    messages: [
      {
        id: "m-5",
        role: "user",
        content: "Where can I download my PDF invoice for November?",
        timestamp: "Yesterday",
      },
      {
        id: "m-6",
        role: "assistant",
        content:
          "You can download all monthly invoices from Account Settings → Billing → Invoice History. Let me know if you need it resent to your billing email.",
        timestamp: "Yesterday",
      },
    ],
  },
  {
    id: "conv-3",
    title: "Return policy for unopened items",
    messages: [
      {
        id: "m-7",
        role: "user",
        content: "What is your return window for unopened hardware accessories?",
        timestamp: "Dec 18",
      },
      {
        id: "m-8",
        role: "assistant",
        content:
          "Unopened items can be returned within 30 days of delivery for a full refund. Return shipping labels are provided free of charge from your order details page.",
        timestamp: "Dec 18",
      },
    ],
  },
];
