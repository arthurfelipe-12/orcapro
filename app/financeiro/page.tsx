"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  type Lancamento,
  type Situacao,
  dataBR,
  estornar,
  hojeISO,
  listarLancamentos,
  marcarRecebido,
  moeda,
  situacaoDo,
} from "@/lib/financeiro";

type Filtro = "todos" | "aberto" | "atrasado" | "pago";

const FILTROS: { valor: Filtro; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "aberto", rotulo: "A vencer" },
  { valor: "atrasado", rotulo: "Atrasados" },
  { valor: "pago", rotulo: "Recebidos" },
];

const CORES: Record<Situacao, string> = {
  pago: "bg-green-50 text-green-700 border-green-200",
  atrasado: "bg-red-50 text-red-700 border-red-200",
  aberto: "bg-amber-50 text-amber-700 border-amber-200",
};

const ROTULOS: Record<Situacao, string> = {
  pago: "Recebido",
  atrasado: "Atrasado",
  aberto: "A vencer",
};

export default function Financeiro() {
  const router = useRouter();
  const [montado, setMontado] = useState(false);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    setMontado(true);
  }, []);

  useEffect(() => {
    if (!montado) return;
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [montado]);

  async function carregar() {
    try {
      const { data: sessao } = await supabase.auth.getSession();
      if (!sessao.session) {
        router.replace("/login");
        return;
      }

      const { lancamentos: lista, erro: falha } = await listarLancamentos();
      setLancamentos(lista);
      if (falha) setErro(falha);
    } catch (e) {
      console.error("Erro ao carregar financeiro:", e);
      setErro("Não foi possível carregar os lançamentos.");
    } finally {
      setCarregando(false);
    }
  }

  async function receber(l: Lancamento) {
    setOcupado(l.id);
    setErro("");
    const falha = await marcarRecebido(l.id, hojeISO());
    setOcupado(null);

    if (falha) {
      setErro(falha);
      return;
    }

    setLancamentos((lista) =>
      lista.map((x) => (x.id === l.id ? { ...x, recebido_em: hojeISO() } : x))
    );
  }

  async function desfazer(l: Lancamento) {
    setOcupado(l.id);
    setErro("");
    const falha = await estornar(l.id);
    setOcupado(null);

    if (falha) {
      setErro(falha);
      return;
    }

    setLancamentos((lista) =>
      lista.map((x) => (x.id === l.id ? { ...x, recebido_em: null } : x))
    );
  }

  if (!montado || carregando) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
        <p className="text-base text-[#5A5A5A]">Carregando...</p>
      </div>
    );
  }

  const agora = new Date();
  const mesAtual = agora.getMonth();
  const anoAtual = agora.getFullYear();

  let aReceber = 0;
  let atrasado = 0;
  let recebidoMes = 0;
  let recebidoTotal = 0;

  for (const l of lancamentos) {
    const s = situacaoDo(l);

    if (s === "pago") {
      recebidoTotal += Number(l.valor || 0);
      if (l.recebido_em) {
        const d = new Date(`${l.recebido_em}T00:00:00`);
        if (d.getMonth() === mesAtual && d.getFullYear() === anoAtual) {
          recebidoMes += Number(l.valor || 0);
        }
      }
    } else if (s === "atrasado") {
      atrasado += Number(l.valor || 0);
    } else {
      aReceber += Number(l.valor || 0);
    }
  }

  const visiveis =
    filtro === "todos"
      ? lancamentos
      : lancamentos.filter((l) => situacaoDo(l) === filtro);

  return (
    <div className="min-h-screen bg-[#FDFBF8]">
      <header className="bg-white border-b border-[#EDE7DF]">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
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
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C]"
          >
            Voltar ao painel
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">Financeiro</h1>
        <p className="text-base text-[#5A5A5A] mb-6">
          O que você tem a receber, o que está atrasado e o que já entrou.
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="bg-white border border-[#EDE7DF] rounded-xl p-4">
            <p className="text-sm text-[#5A5A5A] mb-1">A receber</p>
            <p className="text-xl font-bold text-[#1A1A1A]">{moeda(aReceber)}</p>
          </div>
          <div className="bg-white border border-[#EDE7DF] rounded-xl p-4">
            <p className="text-sm text-[#5A5A5A] mb-1">Atrasado</p>
            <p className={`text-xl font-bold ${atrasado > 0 ? "text-red-600" : "text-[#1A1A1A]"}`}>
              {moeda(atrasado)}
            </p>
          </div>
          <div className="bg-white border border-[#EDE7DF] rounded-xl p-4">
            <p className="text-sm text-[#5A5A5A] mb-1">Recebido no mês</p>
            <p className="text-xl font-bold text-green-700">{moeda(recebidoMes)}</p>
          </div>
          <div className="bg-white border border-[#EDE7DF] rounded-xl p-4">
            <p className="text-sm text-[#5A5A5A] mb-1">Recebido total</p>
            <p className="text-xl font-bold text-green-700">{moeda(recebidoTotal)}</p>
          </div>
        </div>

        <div className="flex gap-1 border-b border-[#EDE7DF] mb-5 overflow-x-auto">
          {FILTROS.map((f) => {
            const total =
              f.valor === "todos"
                ? lancamentos.length
                : lancamentos.filter((l) => situacaoDo(l) === f.valor).length;
            return (
              <button
                key={f.valor}
                type="button"
                onClick={() => setFiltro(f.valor)}
                className={`px-4 py-2.5 text-base font-medium border-b-2 -mb-px transition whitespace-nowrap ${
                  filtro === f.valor
                    ? "border-[#C2410C] text-[#C2410C]"
                    : "border-transparent text-[#5A5A5A] hover:text-[#1A1A1A]"
                }`}
              >
                {f.rotulo} ({total})
              </button>
            );
          })}
        </div>

        {erro && (
          <p className="text-base text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 mb-4">
            {erro}
          </p>
        )}

        {visiveis.length === 0 ? (
          <div className="bg-white border border-[#EDE7DF] rounded-2xl p-10 text-center">
            <p className="text-lg font-medium text-[#1A1A1A] mb-1">
              Nenhuma cobrança aqui
            </p>
            <p className="text-base text-[#5A5A5A]">
              Abra um orçamento aprovado e crie o plano de recebimento.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visiveis.map((l) => {
              const s = situacaoDo(l);
              const doc = l.orcamentos;
              const tituloDoc = doc?.titulo || "Documento";
              const ehOs = doc?.tipo === "os";

              return (
                <div key={l.id} className="bg-white border border-[#EDE7DF] rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className="text-base font-semibold text-[#1A1A1A] truncate">
                          {l.descricao || "Parcela"}
                        </p>
                        <span className={`text-sm font-medium px-2 py-0.5 rounded-full border shrink-0 ${CORES[s]}`}>
                          {ROTULOS[s]}
                        </span>
                      </div>
                      <p className="text-sm text-[#5A5A5A]">
                        {ehOs && doc?.numero
                          ? `OS ${String(doc.numero).padStart(3, "0")}/${doc.ano} · `
                          : ""}
                        {tituloDoc} · vence {dataBR(l.vencimento)}
                        {l.recebido_em ? ` · recebido em ${dataBR(l.recebido_em)}` : ""}
                      </p>
                    </div>
                    <p className="text-lg font-bold text-[#1A1A1A] shrink-0">
                      {moeda(l.valor)}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 mt-3 pt-3 border-t border-[#F2EDE6]">
                    <Link
                      href={`/orcamentos/${l.documento_id}`}
                      className="text-sm font-medium text-[#C2410C] hover:underline"
                    >
                      Abrir documento
                    </Link>
                    {l.recebido_em ? (
                      <button
                        type="button"
                        onClick={() => desfazer(l)}
                        disabled={ocupado === l.id}
                        className="text-sm font-medium text-[#5A5A5A] hover:text-[#C2410C] ml-auto disabled:opacity-60"
                      >
                        {ocupado === l.id ? "..." : "Desfazer"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => receber(l)}
                        disabled={ocupado === l.id}
                        className="text-sm font-medium text-green-700 hover:underline ml-auto disabled:opacity-60"
                      >
                        {ocupado === l.id ? "..." : "Marcar recebido"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
