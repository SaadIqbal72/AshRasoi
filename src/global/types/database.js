export const Constants = {
  public: {
    Enums: {
      booking_channel: [
        "website",
        "mobile_app",
        "chat_bell",
        "whatsapp",
        "phone",
        "walk_in",
        "qr_table",
      ],
      message_kind: ["order", "booking", "event", "feedback", "waitlist"],
      order_status: [
        "new",
        "accepted",
        "cooking",
        "ready",
        "on_the_way",
        "delivered",
        "served",
        "cancelled",
      ],
      payment_method: ["cash", "card", "wallet"],
      reservation_status: [
        "pending",
        "confirmed",
        "seated",
        "completed",
        "cancelled",
        "no_show",
      ],
      service_kind: ["waiter", "bill"],
      service_mode: ["dine_in", "pickup", "delivery"],
      session_status: ["open", "bill_requested", "closed"],
      staff_role: ["owner", "manager", "cashier", "waiter", "chef", "rider"],
      web_payment: ["cod", "card", "wallet", "pay_at_table"],
      web_payment_status: ["unpaid", "pending", "paid", "failed"],
    },
  },
};

