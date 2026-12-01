
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabaseClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!mounted) return;

      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error('Unable to retrieve session:', error.message);
      }

      setSession(data?.session ?? null);
      setUser(data?.session?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Staff can review club and funding requests. A user only ever sees their
  // own row in `staff`, so a row coming back means they're staff.
  const [isStaff, setIsStaff] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) {
      setIsStaff(false);
      return undefined;
    }

    let active = true;
    supabase
      .from('staff')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => active && setIsStaff(Boolean(data)));

    return () => {
      active = false;
    };
  }, [userId]);

  async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) throw error;
    return data;
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    return data;
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) throw error;
  }

  const value = {
    user,
    session,
    loading,
    isAuthenticated: Boolean(user),
    isStaff,
    signUp,
    signIn,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
