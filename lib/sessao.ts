import { supabase } from "./supabase";

export async function sessaoValida() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;

  const { data: renovada } = await supabase.auth.refreshSession();
  return renovada.session ?? null;
}

export async function exigirSessao() {
  const sessao = await sessaoValida();

  if (sessao) return sessao;

  // Segunda chance: o token pode estar sendo renovado neste instante.
  return new Promise<null>((resolve) => {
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
