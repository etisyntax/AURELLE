-- Monday to Saturday now open at 08:00 (was 12:00). Sunday stays 13:00.
-- Closing times are unchanged. Booking times and online ordering follow this table.
update public.opening_hours set opens_at = '08:00' where weekday between 1 and 6;
