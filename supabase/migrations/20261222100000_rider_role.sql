-- Riders are staff with their own role. Kept alone, because a new enum value cannot be used in the same transaction.
alter type public.staff_role add value if not exists 'rider';
