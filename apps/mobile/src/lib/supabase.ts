import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";

import { env, envConfigurado } from "./env";

const secureStorage = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

let clienteSupabase: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!envConfigurado) {
    throw new Error("Falta configurar las variables públicas de Supabase.");
  }

  clienteSupabase ??= createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      storage: secureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: "pkce",
    },
  });

  return clienteSupabase;
}
