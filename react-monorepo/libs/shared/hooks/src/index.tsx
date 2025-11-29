// Shared React hooks for the monorepo
// useAuth, useOrders, useSupabaseUser, etc.

import { useState, useEffect } from 'react';
import { supabaseClient } from '@react-monorepo/supabase';

/**
 * Hook to get the current Supabase user
 */
export function useSupabaseUser() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabaseClient.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabaseClient.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return { user, loading };
}

/**
 * Hook for authentication state
 */
export function useAuth() {
  const { user, loading } = useSupabaseUser();
  
  return {
    user,
    loading,
    isAuthenticated: !!user,
  };
}

/**
 * Hook for orders (placeholder - implement based on your needs)
 */
export function useOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Implement order fetching logic
    setLoading(false);
  }, []);

  return { orders, loading };
}

// Export additional hooks as needed














