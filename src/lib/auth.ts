import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { User } from "@supabase/supabase-js";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatar_url?: string;
  is_premium: boolean;
}

// 注册
export async function signUp(
  email: string,
  password: string,
  name?: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: name || "朋友",
      },
    },
  });

  if (error) {
    return { user: null, error: error.message };
  }

  if (data.user) {
    return {
      user: {
        id: data.user.id,
        email: data.user.email || "",
        name: data.user.user_metadata?.name || "朋友",
        is_premium: false,
      },
      error: null,
    };
  }

  return { user: null, error: "注册失败，请重试" };
}

// 登录
export async function signIn(
  email: string,
  password: string
): Promise<{ user: AuthUser | null; error: string | null }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { user: null, error: error.message };
  }

  if (data.user) {
    // 获取用户 profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single();

    return {
      user: {
        id: data.user.id,
        email: data.user.email || "",
        name: profile?.name || data.user.user_metadata?.name || "朋友",
        avatar_url: profile?.avatar_url,
        is_premium: profile?.is_premium || false,
      },
      error: null,
    };
  }

  return { user: null, error: "登录失败，请重试" };
}

// 登出
export async function signOut(): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signOut();
  return { error: error?.message || null };
}

// 获取当前用户
export async function getCurrentUser(): Promise<AuthUser | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  return {
    id: user.id,
    email: user.email || "",
    name: profile?.name || user.user_metadata?.name || "朋友",
    avatar_url: profile?.avatar_url,
    is_premium: profile?.is_premium || false,
  };
}

// 监听认证状态变化
export function onAuthStateChange(
  callback: (user: AuthUser | null) => void
) {
  return supabase.auth.onAuthStateChange(async (event, session) => {
    if (session?.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      callback({
        id: session.user.id,
        email: session.user.email || "",
        name: profile?.name || session.user.user_metadata?.name || "朋友",
        avatar_url: profile?.avatar_url,
        is_premium: profile?.is_premium || false,
      });
    } else {
      callback(null);
    }
  });
}

// React Hook for auth state
interface UseAuthState {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
}

export function useAuth() {
  const [state, setState] = useState<UseAuthState>({
    user: null,
    loading: true,
    error: null,
  });

  // 获取用户信息
  const fetchUser = useCallback(async () => {
    const user = await getCurrentUser();
    setState({ user, loading: false, error: null });
  }, []);

  // 初始化
  useEffect(() => {
    fetchUser();

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event) => {
        if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
          await fetchUser();
        } else if (event === "SIGNED_OUT") {
          setState({ user: null, loading: false, error: null });
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchUser]);

  // 登录
  const handleSignIn = useCallback(async (email: string, password: string) => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const result = await signIn(email, password);
    if (result.error) {
      setState((prev) => ({ ...prev, loading: false, error: result.error }));
    }
    return result;
  }, []);

  // 注册
  const handleSignUp = useCallback(
    async (email: string, password: string, name?: string) => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      const result = await signUp(email, password, name);
      if (result.error) {
        setState((prev) => ({ ...prev, loading: false, error: result.error }));
      }
      return result;
    },
    []
  );

  // 登出
  const handleSignOut = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    const result = await signOut();
    if (result.error) {
      setState((prev) => ({ ...prev, loading: false, error: result.error }));
      return result;
    }
    setState({ user: null, loading: false, error: null });
    return { error: null };
  }, []);

  return {
    ...state,
    signIn: handleSignIn,
    signUp: handleSignUp,
    signOut: handleSignOut,
    isAuthenticated: !!state.user,
    refresh: fetchUser,
  };
}
