import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export async function sessaoValida(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;

  const { data: renovada } = await supabase.auth.refreshSession();
  return renovada.session ?? null;
}

export async function exigirSessao(): Promise<Session | null> {
  const sessao = await sessaoValida();
  if (sessao) return sessao;

  return new Promise<Session | null>((resolve) => {
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      if (s) {
        data.subscription.unsubscribe();
        resolve(s);
        return;
      }
      if (evento === "SIGNED_OUT" || evento === "INITIAL_SESSION") {
        data.subscription.unsubscribe();
        resolve(null);
      }
    });

    setTimeout(() => {
      data.subscription.unsubscribe();
      resolve(null);
    }, 3000);
  });
}
