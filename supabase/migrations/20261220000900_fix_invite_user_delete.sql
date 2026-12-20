-- AURÉLLE / AUR-WEB-001
-- 09. Fix: allow deleting a user who accepted a staff invite
-- The old rule required accepted_by whenever accepted_at was set. Deleting that
-- user clears accepted_by (on delete set null), which broke the rule and blocked
-- the delete. The invite now keeps its accepted date as history; accepted_by may
-- be empty once the account is gone, but can never be set without a date.

alter table public.staff_invites
  drop constraint staff_invites_accepted_pair,
  add constraint staff_invites_accepted_by_needs_date
    check (accepted_by is null or accepted_at is not null);
