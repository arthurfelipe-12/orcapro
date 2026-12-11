"use client";
import Link from "next/link";

export default function Escolher() {
  return (
    <div className="min-h-screen bg-[#FDFBF8]">
      <header className="bg-white border-b border-[#EDE7DF]">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#C2410C] flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-[#1A1A1A]">OrçaPro</span>
          </Link>
          <Link
            href="/dashboard"
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C] transition"
          >
            Voltar ao painel
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-[#1A1A1A] mb-2">
          O que você vai criar?
        </h1>
        <p className="text-base text-[#5A5A5A] mb-8">
          Escolha o tipo de documento. Você pode começar por uma estimativa
          rápida e detalhar depois.
        </p>

        <div className="space-y-4">
          <Link
            href="/orcamentos"
            className="block bg-white border border-[#EDE7DF] rounded-2xl p-6 hover:border-[#C2410C] hover:shadow-[0_12px_30px_-18px_rgba(194,65,12,.5)] transition"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FDF0E8] flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 text-[#C2410C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xl font-semibold text-[#1A1A1A] mb-1">
                  Orçamento
                </p>
                <p className="text-base text-[#5A5A5A] leading-relaxed">
                  Proposta completa com itens, quantidades, custos internos,
                  margem e PDF com sua logo.
                </p>
              </div>
              <svg className="w-5 h-5 text-[#C2410C] shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          <Link
            href="/ordens-servico/nova"
            className="block bg-white border border-[#EDE7DF] rounded-2xl p-6 hover:border-[#C2410C] hover:shadow-[0_12px_30px_-18px_rgba(194,65,12,.5)] transition"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FDF0E8] flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 text-[#C2410C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 3h6v4H9V3zM9 12h6M9 16h4" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xl font-semibold text-[#1A1A1A] mb-1">
                  Ordem de serviço
                </p>
                <p className="text-base text-[#5A5A5A] leading-relaxed">
                  Registra o contratempo que apareceu na obra e o serviço extra
                  que ele gerou, com valor e prazo.
                </p>
              </div>
              <svg className="w-5 h-5 text-[#C2410C] shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>

          <Link
            href="/orcamentos?tipo=pre"
            className="block bg-white border border-[#EDE7DF] rounded-2xl p-6 hover:border-[#C2410C] hover:shadow-[0_12px_30px_-18px_rgba(194,65,12,.5)] transition"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FDF0E8] flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 text-[#C2410C]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 7h6m-6 4h6m-6 4h4M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xl font-semibold text-[#1A1A1A] mb-1">
                  Pré-orçamento
                </p>
                <p className="text-base text-[#5A5A5A] leading-relaxed">
                  Estimativa rápida para passar um valor ao cliente antes de
                  detalhar tudo. Fica salva e pode ser completada depois.
                </p>
              </div>
              <svg className="w-5 h-5 text-[#C2410C] shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </Link>
        </div>

        <div className="flex flex-wrap gap-6 mt-8 pt-6 border-t border-[#EDE7DF]">
          <Link
            href="/orcamentos/lista"
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C] underline"
          >
            Ver orçamentos salvos
          </Link>
          <Link
            href="/ordens-servico/lista"
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C] underline"
          >
            Ver ordens de serviço
          </Link>
        </div>
      </main>
    </div>
  );
}
