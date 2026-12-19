"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Estado = "checando" | "pronto" | "invalido";

export default function RedefinirSenha() {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>("checando");
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function preparar() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const falha = url.searchParams.get("error_description");

      if (falha) {
        if (ativo) setEstado("invalido");
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!ativo) return;
        if (error) {
          setEstado("invalido");
          return;
        }
        window.history.replaceState({}, "", "/redefinir-senha");
        setEstado("pronto");
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!ativo) return;
      setEstado(data.session ? "pronto" : "invalido");
    }

    preparar();

    const { data } = supabase.auth.onAuthStateChange((evento) => {
      if (evento === "PASSWORD_RECOVERY" && ativo) setEstado("pronto");
    });

    return () => {
      ativo = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (senha.length < 8) {
      setErro("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (senha !== confirma) {
      setErro("As duas senhas não são iguais.");
      return;
    }

    setCarregando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setCarregando(false);

    if (error) {
      setErro(
        error.message.includes("different")
          ? "A nova senha precisa ser diferente da anterior."
          : "Não foi possível salvar. O link pode ter expirado — peça outro."
      );
      return;
    }

    router.replace("/dashboard");
  }

  const campo =
    "w-full border border-[#D9D2C8] rounded-lg px-4 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]";

  return (
    <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="flex items-center justify-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-[#C2410C] flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <span className="text-lg font-bold text-[#1A1A1A]">OrçaPro</span>
        </Link>

        <div className="bg-white border border-[#EDE7DF] rounded-2xl p-8">
          {estado === "checando" && (
            <p className="text-base text-[#5A5A5A] text-center">
              Validando o link...
            </p>
          )}

          {estado === "invalido" && (
            <>
              <h1 className="text-2xl font-bold text-[#1A1A1A]">Link expirado</h1>
              <p className="text-sm text-[#5A5A5A] mt-2">
                Este link já foi usado ou passou do prazo de 1 hora. Peça um novo para
                continuar.
              </p>
              <Link
                href="/esqueci-senha"
                className="block text-center mt-6 bg-[#C2410C] text-white font-medium py-3 rounded-lg hover:bg-[#9A3412] transition"
              >
                Pedir novo link
              </Link>
            </>
          )}

          {estado === "pronto" && (
            <>
              <h1 className="text-2xl font-bold text-[#1A1A1A]">Criar nova senha</h1>
              <p className="text-sm text-[#5A5A5A] mt-2">
                Escolha uma senha com pelo menos 8 caracteres.
              </p>

              <form onSubmit={salvar} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A1A1A] mb-1.5">
                    Nova senha
                  </label>
                  <input
                    type="password"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={campo}
                    placeholder="Mínimo 8 caracteres"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1A1A1A] mb-1.5">
                    Repita a nova senha
                  </label>
                  <input
                    type="password"
                    value={confirma}
                    onChange={(e) => setConfirma(e.target.value)}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    className={campo}
                    placeholder="Digite de novo"
                  />
                </div>

                {erro && (
                  <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
                    {erro}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={carregando}
                  className="w-full bg-[#C2410C] text-white font-medium py-3 rounded-lg hover:bg-[#9A3412] transition disabled:opacity-60"
                >
                  {carregando ? "Salvando..." : "Salvar nova senha"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
