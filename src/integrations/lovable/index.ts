// Lovable Cloud auth removed — using standard Supabase integration.
export const lovable = {
  auth: {
    signInWithOAuth: async (_provider: string, _opts?: any) => {
      return { error: new Error('OAuth via Lovable Cloud is disabled. Use standard Supabase auth.') };
    },
  },
};
