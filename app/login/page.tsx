"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { verificarTrial } from "@/lib/trial";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [verificando, setVerificando] = useState(true);

  async function irParaPagamento() {
    const plano = localStorage.getItem("plano_escolhido") || "mensal";

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/bloqueado");
        return;
      }

      const resposta = await fetch("/api/mercadopago/preferencia", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ plano }),
      });

      const dados = await resposta.json();

      if (!resposta.ok || !dados.init_point) {
        router.replace("/bloqueado");
        return;
      }

      localStorage.removeItem("plano_escolhido");
      window.location.href = dados.init_point;
    } catch {
      router.replace("/bloqueado");
    }
  }

  // Se já existe sessão salva no aparelho, entra direto sem pedir login.
  useEffect(() => {
    let ativo = true;

    async function conferirSessao() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!ativo) return;

        if (!data.session) {
          setVerificando(false);
          return;
        }

        const trial = await verificarTrial();
        if (!ativo) return;

        if (trial.expirado) {
          setVerificando(false);
          await irParaPagamento();
          return;
        }

        router.replace("/dashboard");
      } catch {
        if (ativo) setVerificando(false);
      }
    }

    conferirSessao();

    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha,
    });

    if (error) {
      setCarregando(false);
      setErro("E-mail ou senha incorretos.");
      return;
    }

    const trial = await verificarTrial();

    if (trial.expirado) {
      await irParaPagamento();
      setCarregando(false);
      return;
    }

    setCarregando(false);
    router.replace("/dashboard");
  }

  if (verificando) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center px-6">
        <p className="text-base text-[#5A5A5A]">Verificando sua sessão...</p>
      </div>
    );
  }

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
          <h1 className="text-2xl font-bold text-[#1A1A1A]">Entrar na conta</h1>
          <p className="text-sm text-[#5A5A5A] mt-2">Acesse seus orçamentos.</p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#1A1A1A] mb-1.5">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full border border-[#D9D2C8] rounded-lg px-4 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1A1A1A] mb-1.5">Senha</label>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full border border-[#D9D2C8] rounded-lg px-4 py-2.5 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                placeholder="Sua senha"
              />
            </div>

            <div className="text-right">
              <Link
                href="/esqueci-senha"
                className="text-sm text-[#C2410C] font-medium hover:underline"
              >
                Esqueci minha senha
              </Link>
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
              {carregando ? "Entrando..." : "Entrar"}
            </button>
          </form>

          <p className="text-sm text-[#5A5A5A] text-center mt-6">
            Não tem conta?{" "}
            <Link href="/cadastro" className="text-[#C2410C] font-medium hover:underline">
              Criar conta grátis
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
