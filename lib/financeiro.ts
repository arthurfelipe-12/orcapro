import { supabase } from "./supabase";

export type Lancamento = {
  id: string;
  documento_id: string;
  tipo: string;
  numero: number;
  descricao: string | null;
  valor: number;
  vencimento: string;
  recebido_em: string | null;
  forma_pagamento: string | null;
  orcamentos?: {
    titulo: string;
    tipo: string | null;
    numero: number | null;
    ano: number | null;
  } | null;
};

export type Situacao = "pago" | "atrasado" | "aberto";

const CAMPOS =
  "id, documento_id, tipo, numero, descricao, valor, vencimento, recebido_em, forma_pagamento";

const CAMPOS_COM_DOCUMENTO = `${CAMPOS}, orcamentos(titulo, tipo, numero, ano)`;

export function situacaoDo(l: Lancamento): Situacao {
  if (l.recebido_em) return "pago";
  if (!l.vencimento) return "aberto";

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const venc = new Date(`${String(l.vencimento).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(venc.getTime())) return "aberto";

  return venc < hoje ? "atrasado" : "aberto";
}

export function moeda(v: number) {
  return Number(v || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function dataBR(iso: string | null | undefined) {
  if (!iso) return "sem data";
  const apenasData = String(iso).slice(0, 10);
  const [a, m, d] = apenasData.split("-");
  if (!a || !m || !d) return "sem data";
  return `${d}/${m}/${a}`;
}

export function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export async function listarLancamentos() {
  const { data, error } = await supabase
    .from("contas_receber")
    .select(CAMPOS_COM_DOCUMENTO)
    .order("vencimento", { ascending: true });

  return {
    lancamentos: (data as unknown as Lancamento[]) || [],
    erro: error?.message ?? null,
  };
}

export async function listarDoDocumento(documentoId: string) {
  const { data, error } = await supabase
    .from("contas_receber")
    .select(CAMPOS)
    .eq("documento_id", documentoId)
    .order("vencimento", { ascending: true });

  return {
    lancamentos: (data as unknown as Lancamento[]) || [],
    erro: error?.message ?? null,
  };
}

export async function gerarPlano(
  documentoId: string,
  sinalPercentual: number,
  numParcelas: number,
  primeiroVencimento: string,
  intervaloDias = 30
) {
  const { error } = await supabase.rpc("gerar_plano_recebimento", {
    p_documento_id: documentoId,
    p_sinal_percentual: sinalPercentual,
    p_num_parcelas: numParcelas,
    p_primeiro_vencimento: primeiroVencimento,
    p_intervalo_dias: intervaloDias,
  });

  return error?.message ?? null;
}

export async function marcarRecebido(id: string, data: string) {
  const { error } = await supabase
    .from("contas_receber")
    .update({ recebido_em: data })
    .eq("id", id);

  return error?.message ?? null;
}

export async function estornar(id: string) {
  const { error } = await supabase
    .from("contas_receber")
    .update({ recebido_em: null })
    .eq("id", id);

  return error?.message ?? null;
}

export async function apagarEmAberto(documentoId: string) {
  const { error } = await supabase
    .from("contas_receber")
    .delete()
    .eq("documento_id", documentoId)
    .is("recebido_em", null);

  return error?.message ?? null;
}
