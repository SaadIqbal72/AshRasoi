-- "My account" is only for signed-in guests (Supabase gives new functions to anon by default).
revoke execute on function public.get_my_account(text) from anon;
