// The database raises short reason codes. This turns them into guest-facing copy,
// so the wording lives in one place and never shows raw database errors.
const MESSAGES: Record<string, string> = {
  slot_full: "That time has just filled up. Please choose another time.",
  date_in_past: "Please choose a date from today onwards.",
  date_too_far: "We take bookings up to 60 days ahead.",
  closed_date: "We're closed on that date.",
  closed_day: "We're closed on that day.",
  outside_hours: "Please choose a time within our booking hours.",
  invalid_slot: "Please choose one of the listed times.",
  too_soon: "That time is a little too soon for us to prepare. Please choose a later slot.",
  party_size_not_allowed: "For larger parties, please contact us and we'll arrange it personally.",
  experience_not_found: "That experience is no longer available.",
  item_sold_out: "One of your dishes has just sold out at this kitchen. Please review your basket.",
  item_unavailable: "One of your dishes has just become unavailable. Please review your cart.",
  invalid_quantity: "Please check the quantities in your cart.",
  invalid_items: "Your cart looks empty. Please add a dish first.",
  zone_not_supported: "That area isn't covered by this branch. Choose another area or pick up instead.",
  address_required: "Please enter a delivery address.",
  kitchen_closed: "Our kitchen has closed for online orders today.",
  not_open_yet: "Online ordering opens when we do. Please check our hours.",
  closed_today: "We're closed today. Please check our opening hours.",
  invalid_name: "Please enter your full name.",
  invalid_email: "Please enter a valid email address.",
  invalid_phone: "Please enter a valid phone number.",
  branch_not_found: "Please choose one of our branches.",
  notes_too_long: "Please keep your notes a little shorter.",
  invalid_topic: "Please choose what your message is about.",
  message_length: "Please write a message of at least a few words.",
  invalid_guests: "Please check the number of guests.",
  invalid_date: "Please choose a date from today onwards.",
  too_many_messages: "We've received several messages from this email today. We'll reply soon, or call the restaurant if it's urgent.",
  requests_too_long: "Please keep special requests under 1,000 characters.",
};

export function friendlyError(raw: string | undefined | null) {
  if (!raw) return "Something went wrong. Please try again.";
  const code = Object.keys(MESSAGES).find((k) => raw.includes(k));
  return code ? MESSAGES[code] : "Something went wrong. Please try again.";
}
