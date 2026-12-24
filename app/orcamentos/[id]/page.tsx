"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import BotaoPdf from "./pdf";
import FinanceiroDocumento from "./financeiro";

type Cliente = {
  nome: string;
  telefone: string | null;
  documento: string | null;
  email: string | null;
  endereco: string | null;
};

type Orcamento = {
  id: string;
  numero: number | null;
  ano: number | null;
  titulo: string;
  escopo: string | null;
  descricao: string | null;
  valor_total: number;
  custo_interno: number | null;
  margem_percentual: number | null;
  validade_dias: number | null;
  prazo_execucao: string | null;
  forma_pagamento: string | null;
  garantia: string | null;
  status: string | null;
  tipo: string | null;
  created_at: string;
  desconto_tipo: string | null;
  desconto_valor: number | null;
  clientes: Cliente | null;
};

type Item = {
  id: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valor_unitario: number;
  valor_total: number;
  material_incluso: boolean | null;
  custo_material: number | null;
};

type Imagem = {
  id: string;
  url: string;
  ordem: number;
  descricao: string | null;
};

function DetalheOrcamentoConteudo() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [orcamento, setOrcamento] = useState<Orcamento | null>(null);
  const [itens, setItens] = useState<Item[]>([]);
  const [imagens, setImagens] = useState<Imagem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [excluindo, setExcluindo] = useState(false);

  const [empresa, setEmpresa] = useState({
    nome: "Minha empresa",
    subtitulo: null as string | null,
    logo: null as string | null,
    assinatura: null as string | null,
    telefone: null as string | null,
    documento: null as string | null,
    email: null as string | null,
    endereco: null as string | null,
    site: null as string | null,
  });

  useEffect(() => {
    if (id) {
      carregar();
      carregarEmpresa();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function carregar() {
    const { data: sessao } = await supabase.auth.getSession();

    if (!sessao.session) {
      router.push("/login");
      return;
    }

    const { data: orc, error } = await supabase
      .from("orcamentos")
      .select(
        "id, numero, ano, titulo, escopo, descricao, valor_total, custo_interno, margem_percentual, validade_dias, prazo_execucao, forma_pagamento, garantia, status, tipo, created_at, desconto_tipo, desconto_valor, clientes(nome, telefone, documento, email, endereco)"
      )
      .eq("id", id)
      .single();

    if (error || !orc) {
      setErro("Documento não encontrado.");
      setCarregando(false);
      return;
    }

    setOrcamento(orc as unknown as Orcamento);

    const { data: itensData } = await supabase
      .from("itens_orcamento")
      .select(
        "id, descricao, quantidade, unidade, valor_unitario, valor_total, material_incluso, custo_material"
      )
      .eq("orcamento_id", id)
      .order("ordem");

    setItens((itensData as Item[]) || []);

    const { data: imagensData } = await supabase
      .from("orcamento_imagens")
      .select("id, url, ordem, descricao")
      .eq("orcamento_id", id)
      .order("ordem");

    setImagens((imagensData as Imagem[]) || []);
    setCarregando(false);
  }

  async function carregarEmpresa() {
    const campos =
      "nome_empresa, logo_url, assinatura_url, telefone, documento, email_empresa, endereco, site";

    const tentativa = await supabase
      .from("configuracoes")
      .select(`${campos}, subtitulo`)
      .maybeSingle();

    const data = tentativa.error
      ? (await supabase.from("configuracoes").select(campos).maybeSingle()).data
      : tentativa.data;

    if (data) {
      setEmpresa({
        nome: data.nome_empresa || "Minha empresa",
        subtitulo: (data as { subtitulo?: string | null }).subtitulo || null,
        logo: data.logo_url || null,
        assinatura: data.assinatura_url || null,
        telefone: data.telefone || null,
        documento: data.documento || null,
        email: data.email_empresa || null,
        endereco: data.endereco || null,
        site: data.site || null,
      });
    }
  }

  async function mudarStatus(novo: string) {
    if (!orcamento) return;

    const { error } = await supabase
      .from("orcamentos")
      .update({ status: novo })
      .eq("id", orcamento.id);

    if (error) {
      setErro(error.message);
      return;
    }

    setOrcamento({ ...orcamento, status: novo });
  }

  async function excluir() {
    if (!orcamento) return;
    if (!confirm("Excluir este registro? Essa ação não pode ser desfeita.")) return;

    setExcluindo(true);

    await supabase.from("itens_orcamento").delete().eq("orcamento_id", orcamento.id);
    await supabase.from("orcamento_imagens").delete().eq("orcamento_id", orcamento.id);
    await supabase.from("contas_receber").delete().eq("documento_id", orcamento.id);

    const { error } = await supabase.from("orcamentos").delete().eq("id", orcamento.id);

    if (error) {
      setExcluindo(false);
      setErro(error.message);
      return;
    }

    router.push("/orcamentos/lista");
  }

  const moeda = (v: number) =>
    Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const dataBR = (iso: string) =>
    new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  if (carregando) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
        <p className="text-base text-[#5A5A5A]">Carregando...</p>
      </div>
    );
  }

  if (!orcamento) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
        <div className="text-center">
          <p className="text-base text-[#1A1A1A] font-medium mb-3">
            {erro || "Documento não encontrado."}
          </p>
          <Link
            href="/orcamentos/lista"
            className="text-base text-[#C2410C] hover:underline"
          >
            Voltar para a lista
          </Link>
        </div>
      </div>
    );
  }

  const ehPre = orcamento.tipo === "pre";
  const ehOs = orcamento.tipo === "os";

  const rotuloDocumento = ehOs
    ? "Ordem de serviço"
    : ehPre
    ? "Pré-orçamento"
    : "Orçamento";

  const margem = Number(orcamento.margem_percentual || 0);
  const margemBaixa = margem < 20;
  const custoInterno = Number(orcamento.custo_interno || 0);
  const lucro = Number(orcamento.valor_total) - custoInterno;

  const statusCor =
    orcamento.status === "aprovado"
      ? "bg-green-50 text-green-700 border-green-200"
      : orcamento.status === "recusado"
      ? "bg-red-50 text-red-700 border-red-200"
      : "bg-amber-50 text-amber-700 border-amber-200";

  const statusRotulo =
    orcamento.status === "aprovado"
      ? "Aprovado"
      : orcamento.status === "recusado"
      ? "Recusado"
      : "Pendente";

  const subtotalItens = itens.reduce((s, i) => s + Number(i.valor_total || 0), 0);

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
            href="/orcamentos/lista"
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C]"
          >
            Voltar para a lista
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#C2410C] mb-1 uppercase tracking-wide">
              {rotuloDocumento}
              {ehOs && orcamento.numero
                ? ` ${String(orcamento.numero).padStart(3, "0")}/${orcamento.ano}`
                : ""}
            </p>
            <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">
              {orcamento.titulo}
            </h1>
            <p className="text-base text-[#5A5A5A]">
              {orcamento.clientes?.nome || "Sem cliente"} · {dataBR(orcamento.created_at)}
            </p>
          </div>
          <span className={`text-sm font-medium px-3 py-1 rounded-full border shrink-0 ${statusCor}`}>
            {statusRotulo}
          </span>
        </div>

        {erro && (
          <p className="text-base text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 mb-4">
            {erro}
          </p>
        )}

        {orcamento.clientes && (
          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A] mb-3">Cliente</h2>
            <div className="space-y-1 text-base">
              <p className="text-[#1A1A1A] font-semibold">{orcamento.clientes.nome}</p>
              {orcamento.clientes.telefone && (
                <p className="text-[#5A5A5A]">
                  <span className="text-[#8A8A8A]">Telefone:</span>{" "}
                  {orcamento.clientes.telefone}
                </p>
              )}
              {orcamento.clientes.documento && (
                <p className="text-[#5A5A5A]">
                  <span className="text-[#8A8A8A]">CPF/CNPJ:</span>{" "}
                  {orcamento.clientes.documento}
                </p>
              )}
              {orcamento.clientes.email && (
                <p className="text-[#5A5A5A]">
                  <span className="text-[#8A8A8A]">E-mail:</span>{" "}
                  {orcamento.clientes.email}
                </p>
              )}
              {orcamento.clientes.endereco && (
                <p className="text-[#5A5A5A]">
                  <span className="text-[#8A8A8A]">Endereço da obra:</span>{" "}
                  {orcamento.clientes.endereco}
                </p>
              )}
            </div>
          </section>
        )}

        {(orcamento.escopo || orcamento.descricao) && (
          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A] mb-2">
              Escopo do serviço
            </h2>
            <p className="text-base text-[#5A5A5A] whitespace-pre-wrap">
              {orcamento.escopo || orcamento.descricao}
            </p>
          </section>
        )}

        <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
          <h2 className="text-lg font-semibold text-[#1A1A1A] mb-3">Itens</h2>
          {itens.length === 0 ? (
            <p className="text-base text-[#5A5A5A]">Nenhum item cadastrado.</p>
          ) : (
            <div className="space-y-2">
              {itens.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 py-2 border-b border-[#F2EDE6] last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-[#1A1A1A]">
                      {item.descricao}
                    </p>
                    <p className="text-sm text-[#5A5A5A]">
                      {Number(item.quantidade)} {item.unidade} × {moeda(item.valor_unitario)}
                      {item.material_incluso === false && " · só mão de obra"}
                    </p>
                  </div>
                  <strong className="text-base text-[#1A1A1A] shrink-0">
                    {moeda(item.valor_total)}
                  </strong>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-[#F2EDE6] space-y-1">
            {Number(orcamento.desconto_valor || 0) > 0 && (
              <>
                <div className="flex justify-between text-base text-[#5A5A5A]">
                  <span>Subtotal</span>
                  <span>{moeda(subtotalItens)}</span>
                </div>
                <div className="flex justify-between text-base text-[#C2410C]">
                  <span>
                    Desconto
                    {orcamento.desconto_tipo === "percentual"
                      ? ` (${Number(orcamento.desconto_valor)}%)`
                      : ""}
                  </span>
                  <span>
                    -{" "}
                    {moeda(
                      orcamento.desconto_tipo === "percentual"
                        ? (subtotalItens * Number(orcamento.desconto_valor)) / 100
                        : Number(orcamento.desconto_valor)
                    )}
                  </span>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-base text-[#5A5A5A]">Total</span>
              <strong className="text-xl text-[#1A1A1A]">
                {moeda(orcamento.valor_total)}
              </strong>
            </div>
          </div>
        </section>

        {imagens.length > 0 && (
          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A] mb-3">
              Registro fotográfico
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {imagens.map((img, idx) => (
                <div key={img.id} className="border border-[#EDE7DF] rounded-lg overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.url}
                    alt={img.descricao || `Foto ${idx + 1}`}
                    className="w-full aspect-square object-cover"
                  />
                  <p className="px-2 py-2 text-sm text-[#5A5A5A]">
                    {img.descricao?.trim() || `Foto ${idx + 1}`}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
          <h2 className="text-lg font-semibold text-[#1A1A1A] mb-1">Resultado interno</h2>
          <p className="text-sm text-[#5A5A5A] mb-3">
            Só você vê. Não aparece no PDF do cliente.
          </p>
          <div className="space-y-1 text-base">
            <div className="flex justify-between text-[#5A5A5A]">
              <span>Custo total</span>
              <span>{moeda(custoInterno)}</span>
            </div>
            <div className={`flex justify-between font-medium ${lucro >= 0 ? "text-green-700" : "text-red-600"}`}>
              <span>Lucro real</span>
              <span>{moeda(lucro)}</span>
            </div>
            <div className={`flex justify-between font-medium ${margemBaixa ? "text-red-600" : "text-green-700"}`}>
              <span>Margem real</span>
              <span>{margem.toFixed(1)}%</span>
            </div>
          </div>
          {margemBaixa && (
            <div className="mt-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <p className="text-base text-red-700 font-medium">
                Margem abaixo de 20%. Revise o preço ou reduza o custo.
              </p>
            </div>
          )}
        </section>

        {(orcamento.prazo_execucao ||
          orcamento.forma_pagamento ||
          orcamento.garantia ||
          (!ehOs && orcamento.validade_dias)) && (
          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5 mb-4">
            <h2 className="text-lg font-semibold text-[#1A1A1A] mb-3">Condições</h2>
            <div className="space-y-2 text-base">
              {!ehOs && orcamento.validade_dias && (
                <div className="flex justify-between">
                  <span className="text-[#5A5A5A]">Validade da proposta</span>
                  <span className="text-[#1A1A1A]">{orcamento.validade_dias} dias</span>
                </div>
              )}
              {orcamento.prazo_execucao && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5A5A5A] shrink-0">Prazo de execução</span>
                  <span className="text-[#1A1A1A] text-right">{orcamento.prazo_execucao}</span>
                </div>
              )}
              {orcamento.forma_pagamento && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5A5A5A] shrink-0">Forma de pagamento</span>
                  <span className="text-[#1A1A1A] text-right">{orcamento.forma_pagamento}</span>
                </div>
              )}
              {orcamento.garantia && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#5A5A5A] shrink-0">Garantia</span>
                  <span className="text-[#1A1A1A] text-right">{orcamento.garantia}</span>
                </div>
              )}
            </div>
          </section>
        )}

        {!ehPre && (
          <FinanceiroDocumento
            documentoId={orcamento.id}
            valorTotal={Number(orcamento.valor_total)}
          />
        )}

        <div className="flex flex-wrap gap-3">
          <BotaoPdf
            dados={{
              docId: orcamento.id,
              numero: orcamento.numero,
              ano: orcamento.ano,
              titulo: orcamento.titulo,
              tipo: orcamento.tipo,
              cliente: orcamento.clientes || { nome: "Cliente" },
              data: dataBR(orcamento.created_at),
              escopo: orcamento.escopo || orcamento.descricao,
              valor_total: Number(orcamento.valor_total),
              validade_dias: orcamento.validade_dias,
              prazo_execucao: orcamento.prazo_execucao,
              forma_pagamento: orcamento.forma_pagamento,
              garantia: orcamento.garantia,
              empresa: empresa.nome,
              empresaSubtitulo: empresa.subtitulo,
              empresaInfo: {
                telefone: empresa.telefone,
                documento: empresa.documento,
                email: empresa.email,
                endereco: empresa.endereco,
                site: empresa.site,
              },
              logoUrl: empresa.logo,
              assinaturaUrl: empresa.assinatura,
              itens: itens,
              desconto_tipo: (orcamento.desconto_tipo as "valor" | "percentual" | null) || null,
              desconto_valor: orcamento.desconto_valor,
              fotos: imagens.map((i) => ({ url: i.url, descricao: i.descricao })),
            }}
          />
          <Link
            href={`/novo?id=${orcamento.id}`}
            className="border border-[#C2410C] text-[#C2410C] text-base font-medium px-4 py-2.5 rounded-lg hover:bg-[#FDFBF8] transition"
          >
            Editar
          </Link>
          {!ehOs && (
            <Link
              href={`/novo?tipo=os&orcamento=${orcamento.id}`}
              className="border border-[#D9D2C8] text-[#5A5A5A] text-base font-medium px-4 py-2.5 rounded-lg hover:bg-white transition"
            >
              + Ordem de serviço
            </Link>
          )}
          <select
            value={orcamento.status || "pendente"}
            onChange={(e) => mudarStatus(e.target.value)}
            className="border border-[#D9D2C8] rounded-lg px-3 py-2.5 text-base text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
          >
            <option value="pendente">Pendente</option>
            <option value="aprovado">Aprovado</option>
            <option value="recusado">Recusado</option>
          </select>
          <button
            type="button"
            onClick={excluir}
            disabled={excluindo}
            className="border border-[#D9D2C8] text-[#5A5A5A] text-base font-medium px-4 py-2.5 rounded-lg hover:text-red-600 hover:border-red-200 transition disabled:opacity-60"
          >
            {excluindo ? "Excluindo..." : "Excluir"}
          </button>
          <Link
            href="/orcamentos/lista"
            className="ml-auto border border-[#D9D2C8] text-[#5A5A5A] text-base font-medium px-4 py-2.5 rounded-lg hover:bg-white transition"
          >
            Voltar
          </Link>
        </div>
      </main>
    </div>
  );
}

export default function DetalheOrcamento() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
          <p className="text-base text-[#5A5A5A]">Carregando...</p>
        </div>
      }
    >
      <DetalheOrcamentoConteudo />
    </Suspense>
  );
}
