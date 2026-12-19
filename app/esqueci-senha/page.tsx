"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setCarregando(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/redefinir-senha`,
    });

    setCarregando(false);

    if (error) {
      setErro("Não foi possível enviar o e-mail. Confira o endereço e tente de novo.");
      return;
    }

    setEnviado(true);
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
          {enviado ? (
            <>
              <h1 className="text-2xl font-bold text-[#1A1A1A]">Confira seu e-mail</h1>
              <p className="text-sm text-[#5A5A5A] mt-2">
                Se existir uma conta com <strong>{email}</strong>, o link para criar uma
                nova senha chega em instantes. O link vale por 1 hora.
              </p>
              <p className="text-sm text-[#5A5A5A] mt-3">
                Não achou? Olhe na caixa de spam ou lixo eletrônico.
              </p>
              <Link
                href="/login"
                className="block text-center mt-6 text-[#C2410C] font-medium hover:underline"
              >
                Voltar para o login
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-[#1A1A1A]">Esqueceu a senha?</h1>
              <p className="text-sm text-[#5A5A5A] mt-2">
                Informe o e-mail da sua conta. Enviamos um link para você criar uma senha nova.
              </p>

              <form onSubmit={enviar} className="mt-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A1A1A] mb-1.5">
                    E-mail
                  </label>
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
                  {carregando ? "Enviando..." : "Enviar link"}
                </button>
              </form>

              <p className="text-sm text-[#5A5A5A] text-center mt-6">
                <Link href="/login" className="text-[#C2410C] font-medium hover:underline">
                  Voltar para o login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
