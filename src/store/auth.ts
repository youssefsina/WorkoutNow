"use client";

import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

interface AuthState {
  user: User | null;
  ready: boolean;
  /** True after opening a password-reset link, until a new password is set. */
  recovering: boolean;
  init: () => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirm: boolean }>;
  resetPassword: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

let started = false;
const OFF = "Accounts are not enabled on this deployment.";
const back = () => `${window.location.origin}/me`;

/** Supabase error messages, reworded where they are unclear. */
function friendly(msg?: string | null): string | null {
  if (!msg) return null;
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/email not confirmed/i.test(msg)) return "Confirm your email first. Check your inbox for the link.";
  if (/already registered/i.test(msg)) return "That email already has an account. Sign in instead.";
  if (/rate limit/i.test(msg)) return "Too many attempts. Wait a minute and try again.";
  return msg;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  recovering: false,

  init: () => {
    if (started) return;
    started = true;
    const sb = supabase();
    if (!sb) {
      set({ ready: true });
      return;
    }
    sb.auth.getSession().then(({ data }) => set({ user: data.session?.user ?? null, ready: true }));
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") set({ recovering: true });
      set((s) => (s.user?.id === session?.user?.id ? s : { user: session?.user ?? null }));
    });
  },

  signIn: async (email, password) => {
    const sb = supabase();
    if (!sb) return OFF;
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    return friendly(error?.message);
  },

  signUp: async (email, password) => {
    const sb = supabase();
    if (!sb) return { error: OFF, needsConfirm: false };
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: back() } });
    // With email confirmation on, an existing address returns a user with no identities.
    if (!error && data.user && data.user.identities?.length === 0) {
      return { error: "That email already has an account. Sign in instead.", needsConfirm: false };
    }
    return { error: friendly(error?.message), needsConfirm: !error && !data.session };
  },

  resetPassword: async (email) => {
    const sb = supabase();
    if (!sb) return OFF;
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: back() });
    return friendly(error?.message);
  },

  updatePassword: async (password) => {
    const sb = supabase();
    if (!sb) return OFF;
    const { error } = await sb.auth.updateUser({ password });
    if (!error) set({ recovering: false });
    return friendly(error?.message);
  },

  signOut: async () => {
    await supabase()?.auth.signOut();
    set({ user: null, recovering: false });
  },
}));
