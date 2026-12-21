"use client";

import { useEffect, useState } from "react";
import {
  type Lancamento,
  apagarEmAberto,
  dataBR,
  estornar,
  gerarPlano,
  hojeISO,
  listarDoDocumento,
  marcarRecebido,
  moeda,
  situacaoDo,
} from "@/lib/financeiro";

function daquiA(dias: number) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default function FinanceiroDocumento({
  documentoId,
  valorTotal,
}: {
  documentoId: string;
  valorTotal: number;
}) {
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [sinal, setSinal] = useState("30");
  const [parcelas, setParcelas] = useState("2");
  const [primeiro, setPrimeiro] = useState("");
  const [intervalo, setIntervalo] = useState("30");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [ocupado, setOcupado] = useState<string | null>(null);

  useEffect(() => {
    setPrimeiro((atual) => (atual ? atual : daquiA(7)));
  }, []);

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentoId]);

  async function carregar() {
    try {
      const { lancamentos: lista, erro: falha } = await listarDoDocumento(documentoId);
      setLancamentos(lista);
      if (falha) setErro(falha);
    } catch (e) {
      console.error("Erro ao carregar recebimento:", e);
      setErro("Não foi possível carregar o recebimento.");
    } finally {
      setCarregando(false);
    }
  }

  async function criarPlano() {
    setErro("");

    if (!primeiro) {
      setErro("Escolha a data do primeiro vencimento.");
      return;
    }

    setSalvando(true);

    const falha = await gerarPlano(
      documentoId,
      Number(sinal.replace(",", ".")) || 0,
      Number(parcelas) || 0,
      primeiro,
      Number(intervalo) || 30
    );

    if (falha) {
      setSalvando(false);
      setErro(falha);
      return;
    }

    await carregar();
    setSalvando(false);
  }

  async function limpar() {
    if (!confirm("Apagar as parcelas que ainda não foram recebidas?")) return;

    setSalvando(true);
    const falha = await apagarEmAberto(documentoId);
    setSalvando(false);

    if (falha) {
      setErro(falha);
      return;
    }

    await carregar();
  }

  async function receber(l: Lancamento) {
    setOcupado(l.id);
    const falha = await marcarRecebido(l.id, hojeISO());
    setOcupado(null);

    if (falha) {
      setErro(falha);
      return;
    }

    await carregar();
  }

  async function desfazer(l: Lancamento) {
    setOcupado(l.id);
    const falha = await estornar(l.id);
    setOcupado(null);

    if (falha) {
      setErro(falha);
      return;
    }

    await carregar();
  }

  const campo =
    "border border-[#D9D2C8] rounded-lg px-3 py-2 text-base text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]";

  const totalRecebido = lancamentos
    .filter((l) => l.recebido_em)
    .reduce((s, l) => s + Number(l.valor || 0), 0);

  const totalPlanejado = lancamentos.reduce((s, l) => s + Number(l.valor || 0), 0);
  const falta = Number(valorTotal) - totalPlanejado;

  if (carregando) {
    return (
      <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
        <p className="text-base text-[#5A5A5A]">Carregando o financeiro...</p>
      </section>
    );
  }

  return (
    <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
      <h2 className="text-lg font-semibold text-[#1A1A1A] mb-1">Recebimento</h2>
      <p className="text-sm text-[#5A5A5A] mb-4">
        Divida o valor aprovado em sinal e parcelas. Cada uma entra na agenda do
        financeiro com data de vencimento.
      </p>

      {erro && (
        <p className="text-base text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 mb-4">
          {erro}
        </p>
      )}

      {lancamentos.length > 0 && (
        <div className="mb-4">
          <div className="space-y-2">
            {lancamentos.map((l) => {
              const s = situacaoDo(l);
              const cor =
                s === "pago"
                  ? "text-green-700"
                  : s === "atrasado"
                  ? "text-red-600"
                  : "text-amber-700";

              return (
                <div
                  key={l.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-[#F2EDE6] last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-[#1A1A1A]">
                      {l.descricao || "Parcela"}
                    </p>
                    <p className={`text-sm ${cor}`}>
                      {s === "pago"
                        ? `Recebido em ${dataBR(l.recebido_em)}`
                        : `Vence em ${dataBR(l.vencimento)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <strong className="text-base text-[#1A1A1A]">
                      {moeda(l.valor)}
                    </strong>
                    {l.recebido_em ? (
                      <button
                        type="button"
                        onClick={() => desfazer(l)}
                        disabled={ocupado === l.id}
                        className="text-sm text-[#5A5A5A] hover:text-[#C2410C] disabled:opacity-60"
                      >
                        {ocupado === l.id ? "..." : "Desfazer"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => receber(l)}
                        disabled={ocupado === l.id}
                        className="text-sm font-medium text-green-700 hover:underline disabled:opacity-60"
                      >
                        {ocupado === l.id ? "..." : "Receber"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 pt-3 border-t border-[#F2EDE6] flex flex-wrap gap-x-6 gap-y-1 text-base">
            <span className="text-[#5A5A5A]">
              Planejado:{" "}
              <strong className="text-[#1A1A1A]">{moeda(totalPlanejado)}</strong>
            </span>
            <span className="text-[#5A5A5A]">
              Recebido:{" "}
              <strong className="text-green-700">{moeda(totalRecebido)}</strong>
            </span>
            {Math.abs(falta) > 0.01 && (
              <span className="text-[#C2410C]">
                Diferença para o total: <strong>{moeda(falta)}</strong>
              </span>
            )}
          </div>
        </div>
      )}

      <div className="bg-[#FDFBF8] border border-[#EDE7DF] rounded-lg p-4">
        <p className="text-base font-semibold text-[#1A1A1A] mb-3">
          {lancamentos.length > 0 ? "Refazer o plano" : "Criar o plano"}
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <div>
            <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
              Sinal (%)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={sinal}
              onChange={(e) => setSinal(e.target.value)}
              className={`${campo} w-full`}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
              Parcelas
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={parcelas}
              onChange={(e) => setParcelas(e.target.value)}
              className={`${campo} w-full`}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
              Primeiro vencimento
            </label>
            <input
              type="date"
              value={primeiro}
              onChange={(e) => setPrimeiro(e.target.value)}
              className={`${campo} w-full`}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
              Intervalo (dias)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={intervalo}
              onChange={(e) => setIntervalo(e.target.value)}
              className={`${campo} w-full`}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={criarPlano}
            disabled={salvando}
            className="bg-[#C2410C] text-white text-base font-medium px-4 py-2.5 rounded-lg hover:bg-[#9A3412] transition disabled:opacity-60"
          >
            {salvando ? "Gerando..." : "Gerar plano"}
          </button>
          {lancamentos.some((l) => !l.recebido_em) && (
            <button
              type="button"
              onClick={limpar}
              disabled={salvando}
              className="border border-[#D9D2C8] text-[#5A5A5A] text-base font-medium px-4 py-2.5 rounded-lg hover:text-red-600 hover:border-red-200 transition disabled:opacity-60"
            >
              Apagar as não recebidas
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
