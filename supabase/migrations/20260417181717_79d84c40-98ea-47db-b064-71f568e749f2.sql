-- Function to delete the current user's account
CREATE OR REPLACE FUNCTION public.delete_own_user()
RETURNS void AS $$
DECLARE
    current_user_id UUID;
BEGIN
    current_user_id := auth.uid();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Delete from public tables (handled by cascade if set up, or manual)
    DELETE FROM public.profiles WHERE user_id = current_user_id;
    -- Note: This doesn't delete from auth.users directly unless we use admin API.
    -- But we can at least sign out and maybe a trigger on profiles delete?
    -- Actually, we can delete from auth.users if we use a security definer function.
    
    EXECUTE 'DELETE FROM auth.users WHERE id = $1' USING current_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant access to the function
GRANT EXECUTE ON FUNCTION public.delete_own_user() TO authenticated;