# Components

One folder per area of the product. Each component has one job and is reused
everywhere it is needed, rather than copied into variations.

| Folder | Holds |
| --- | --- |
| `layout` | AnnouncementBar, SiteHeader, MobileMenu, SiteFooter, PageTransition |
| `editorial` | SectionLabel, RevealImage, RevealText, SplitFeature, Marquee, PullQuote |
| `menu` | CategoryTabs, MenuItemRow, MenuItemSheet, AvailabilityTag |
| `order` | CartProvider, CartDrawer, QtyStepper, CheckoutForm, ZonePicker, PaystackButton, OrderTimeline |
| `reserve` | DatePicker, SlotGrid, GuestCounter, ReservationForm, DepositNotice, StatusBadge |
| `dash` | DashShell (role-based nav: side menu on laptop, tab bar on phone), StatCard, DataTable, StatusSelect, ItemEditor, ConfirmDialog |
| `ui` | Button (with built-in double-tap lock), Field, Toast, Skeleton, EmptyState, ErrorState |

Rule: anything that touches a secret lives in `lib/server` and imports `server-only`.
Components never import from `lib/server` or `lib/supabase/admin`.
