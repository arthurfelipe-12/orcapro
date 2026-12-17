"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Cliente = { id: string; nome: string };

type Tipo = "orcamento" | "pre" | "os";

type Item = {
  id?: string;
  descricao: string;
  quantidade: string;
  unidade: string;
  valor_unitario: string;
  material_incluso: boolean;
  custo_material: string;
};

type Foto = { url: string; descricao: string };

type Origem = { id: string; titulo: string };

const itemVazio = (): Item => ({
  descricao: "",
  quantidade: "1",
  unidade: "un",
  valor_unitario: "",
  material_incluso: true,
  custo_material: "",
});

const CHAVE_RASCUNHO = "orcapro:novo";

type Rascunho = {
  tipo: Tipo;
  clienteId: string;
  titulo: string;
  escopo: string;
  validade: string;
  custoMaoObra: string;
  custoDeslocamento: string;
  custoIndireto: string;
  prazoExecucao: string;
  formaPagamento: string;
  garantia: string;
  descontoTipo: "valor" | "percentual";
  descontoValor: string;
  fotos: Foto[];
  itens: Item[];
};

const CAMPOS_COMPLETO =
  "id, titulo, escopo, descricao, cliente_id, tipo, validade_dias, prazo_execucao, forma_pagamento, garantia, custo_mao_obra, custo_deslocamento, custo_indireto, desconto_tipo, desconto_valor, numero, ano";

const CAMPOS_MINIMO =
  "id, titulo, escopo, descricao, cliente_id, tipo, validade_dias, prazo_execucao, forma_pagamento, garantia";

function paraNumero(texto: string): number {
  if (!texto) return 0;
  const limpo = texto.replace(/\./g, "").replace(",", ".");
  const n = Number(limpo);
  return isNaN(n) ? 0 : n;
}

function texto(valor: unknown, padrao = ""): string {
  if (valor === null || valor === undefined) return padrao;
  return String(valor);
}

function dinheiroCampo(valor: unknown): string {
  if (valor === null || valor === undefined || valor === "") return "";
  const n = Number(valor);
  if (isNaN(n) || n === 0) return "";
  return n.toFixed(2).replace(".", ",");
}

function leituraFotos(valor: unknown): Foto[] {
  if (!Array.isArray(valor)) return [];
  return valor
    .map((bruto) => {
      if (typeof bruto === "string") return { url: bruto, descricao: "" };
      if (bruto && typeof (bruto as Foto).url === "string") {
        const f = bruto as Partial<Foto>;
        return {
          url: f.url as string,
          descricao: typeof f.descricao === "string" ? f.descricao : "",
        };
      }
      return null;
    })
    .filter(Boolean) as Foto[];
}

function normalizarItens(valor: unknown): Item[] {
  if (!Array.isArray(valor) || valor.length === 0) return [itemVazio()];
  return valor.map((bruto) => {
    const i = (bruto ?? {}) as Partial<Item>;
    return {
      id: typeof i.id === "string" && i.id ? i.id : undefined,
      descricao: typeof i.descricao === "string" ? i.descricao : "",
      quantidade:
        i.quantidade !== undefined && i.quantidade !== null
          ? String(i.quantidade)
          : "1",
      unidade: typeof i.unidade === "string" && i.unidade ? i.unidade : "un",
      valor_unitario:
        i.valor_unitario !== undefined && i.valor_unitario !== null
          ? String(i.valor_unitario)
          : "",
      material_incluso:
        typeof i.material_incluso === "boolean" ? i.material_incluso : true,
      custo_material:
        i.custo_material !== undefined && i.custo_material !== null
          ? String(i.custo_material)
          : "",
    };
  });
}

const TIPOS: { valor: Tipo; rotulo: string }[] = [
  { valor: "orcamento", rotulo: "Orçamento" },
  { valor: "pre", rotulo: "Pré-orçamento" },
  { valor: "os", rotulo: "Ordem de serviço" },
];

export default function NovoDocumento() {
  const router = useRouter();
  const inputFoto = useRef<HTMLInputElement>(null);

  const [tipo, setTipo] = useState<Tipo>("orcamento");
  const [idEdicao, setIdEdicao] = useState("");
  const [carregandoEdicao, setCarregandoEdicao] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [avisoLeitura, setAvisoLeitura] = useState("");
  const [itensCarregados, setItensCarregados] = useState(true);
  const [fotosCarregadas, setFotosCarregadas] = useState(true);
  const [origem, setOrigem] = useState<Origem | null>(null);

  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [clienteId, setClienteId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [escopo, setEscopo] = useState("");
  const [validade, setValidade] = useState("15");
  const [custoMaoObra, setCustoMaoObra] = useState("");
  const [custoDeslocamento, setCustoDeslocamento] = useState("");
  const [custoIndireto, setCustoIndireto] = useState("");
  const [prazoExecucao, setPrazoExecucao] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("");
  const [garantia, setGarantia] = useState("");
  const [descontoTipo, setDescontoTipo] = useState<"valor" | "percentual">("valor");
  const [descontoValor, setDescontoValor] = useState("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [itens, setItens] = useState<Item[]>([itemVazio()]);

  const [rascunhoPronto, setRascunhoPronto] = useState(false);
  const [temRascunho, setTemRascunho] = useState(false);
  const [salvoEm, setSalvoEm] = useState<string | null>(null);

  const ehEdicao = idEdicao !== "";

  useEffect(() => {
    carregarClientes();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("id") || "";
    const tipoUrl = params.get("tipo") || "";
    const origemId = params.get("orcamento") || "";

    if (tipoUrl === "pre" || tipoUrl === "os" || tipoUrl === "orcamento") {
      setTipo(tipoUrl as Tipo);
    }

    if (id) {
      setIdEdicao(id);
      setCarregandoEdicao(true);
      carregarParaEdicao(id);
      setRascunhoPronto(true);
      return;
    }

    try {
      const bruto = localStorage.getItem(CHAVE_RASCUNHO);
      if (bruto) {
        const r = JSON.parse(bruto) as Partial<Rascunho>;
        if (r.tipo === "pre" || r.tipo === "os" || r.tipo === "orcamento")
          setTipo(r.tipo);
        if (typeof r.clienteId === "string") setClienteId(r.clienteId);
        if (typeof r.titulo === "string") setTitulo(r.titulo);
        if (typeof r.escopo === "string") setEscopo(r.escopo);
        if (typeof r.validade === "string" && r.validade) setValidade(r.validade);
        if (typeof r.custoMaoObra === "string") setCustoMaoObra(r.custoMaoObra);
        if (typeof r.custoDeslocamento === "string")
          setCustoDeslocamento(r.custoDeslocamento);
        if (typeof r.custoIndireto === "string") setCustoIndireto(r.custoIndireto);
        if (typeof r.prazoExecucao === "string") setPrazoExecucao(r.prazoExecucao);
        if (typeof r.formaPagamento === "string")
          setFormaPagamento(r.formaPagamento);
        if (typeof r.garantia === "string") setGarantia(r.garantia);
        if (r.descontoTipo === "valor" || r.descontoTipo === "percentual")
          setDescontoTipo(r.descontoTipo);
        if (typeof r.descontoValor === "string") setDescontoValor(r.descontoValor);
        setFotos(leituraFotos(r.fotos));
        setItens(normalizarItens(r.itens).map((i) => ({ ...i, id: undefined })));
        setTemRascunho(true);
      }
    } catch {
      localStorage.removeItem(CHAVE_RASCUNHO);
    }

    setRascunhoPronto(true);

    if (origemId) aplicarOrigem(origemId);
  }, []);

  useEffect(() => {
    if (!rascunhoPronto) return;
    if (ehEdicao) return;

    const temConteudo =
      clienteId.trim() !== "" ||
      titulo.trim() !== "" ||
      escopo.trim() !== "" ||
      prazoExecucao.trim() !== "" ||
      formaPagamento.trim() !== "" ||
      garantia.trim() !== "" ||
      descontoValor.trim() !== "" ||
      custoMaoObra.trim() !== "" ||
      custoDeslocamento.trim() !== "" ||
      custoIndireto.trim() !== "" ||
      fotos.length > 0 ||
      itens.some(
        (i) => i.descricao.trim() !== "" || i.valor_unitario.trim() !== ""
      );

    const timer = setTimeout(() => {
      try {
        if (!temConteudo) {
          localStorage.removeItem(CHAVE_RASCUNHO);
          setTemRascunho(false);
          setSalvoEm(null);
          return;
        }
        const dados: Rascunho = {
          tipo,
          clienteId,
          titulo,
          escopo,
          validade,
          custoMaoObra,
          custoDeslocamento,
          custoIndireto,
          prazoExecucao,
          formaPagamento,
          garantia,
          descontoTipo,
          descontoValor,
          fotos,
          itens: itens.map((i) => ({ ...i, id: undefined })),
        };
        localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
        setTemRascunho(true);
        setSalvoEm(
          new Date().toLocaleTimeString("pt-BR", {
            hour: "2-digit",
            minute: "2-digit",
          })
        );
      } catch {}
    }, 500);

    return () => clearTimeout(timer);
  }, [
    rascunhoPronto,
    ehEdicao,
    tipo,
    clienteId,
    titulo,
    escopo,
    validade,
    custoMaoObra,
    custoDeslocamento,
    custoIndireto,
    prazoExecucao,
    formaPagamento,
    garantia,
    descontoTipo,
    descontoValor,
    fotos,
    itens,
  ]);

  function limparRascunho() {
    if (!confirm("Apagar o rascunho e começar um documento do zero?")) return;
    localStorage.removeItem(CHAVE_RASCUNHO);
    setClienteId("");
    setTitulo("");
    setEscopo("");
    setValidade("15");
    setCustoMaoObra("");
    setCustoDeslocamento("");
    setCustoIndireto("");
    setPrazoExecucao("");
    setFormaPagamento("");
    setGarantia("");
    setDescontoTipo("valor");
    setDescontoValor("");
    setFotos([]);
    setItens([itemVazio()]);
    setTemRascunho(false);
    setSalvoEm(null);
    setErro("");
  }

  async function carregarClientes() {
    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) {
      router.push("/login");
      return;
    }
    const { data } = await supabase
      .from("clientes")
      .select("id, nome")
      .order("nome");
    setClientes(data || []);
  }

  async function aplicarOrigem(docId: string) {
    const { data, error } = await supabase
      .from("orcamentos")
      .select("id, titulo, cliente_id")
      .eq("id", docId)
      .single();

    if (error || !data) return;

    setOrigem({ id: data.id as string, titulo: (data.titulo as string) || "orçamento" });

    if (data.cliente_id) setClienteId(data.cliente_id as string);
  }

  async function carregarParaEdicao(docId: string) {
    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) {
      router.push("/login");
      return;
    }

    let registro: Record<string, unknown> | null = null;
    let parcial = false;

    for (const campos of [CAMPOS_COMPLETO, CAMPOS_MINIMO]) {
      const { data, error } = await supabase
        .from("orcamentos")
        .select(campos)
        .eq("id", docId)
        .single();

      if (!error && data) {
        registro = data as unknown as Record<string, unknown>;
        parcial = campos !== CAMPOS_COMPLETO;
        break;
      }
    }

    if (!registro) {
      setBloqueado(true);
      setErro(
        "Não foi possível ler este documento. A edição foi bloqueada para não apagar nada."
      );
      setCarregandoEdicao(false);
      return;
    }

    setAvisoLeitura(
      parcial
        ? "Alguns campos não puderam ser lidos do banco. Confira os custos internos antes de salvar."
        : ""
    );

    const tipoSalvo = registro.tipo;
    setTipo(tipoSalvo === "pre" ? "pre" : tipoSalvo === "os" ? "os" : "orcamento");

    setClienteId(texto(registro.cliente_id));
    setTitulo(texto(registro.titulo));
    setEscopo(texto(registro.escopo) || texto(registro.descricao));
    setValidade(texto(registro.validade_dias, "15") || "15");
    setPrazoExecucao(texto(registro.prazo_execucao));
    setFormaPagamento(texto(registro.forma_pagamento));
    setGarantia(texto(registro.garantia));
    setCustoMaoObra(dinheiroCampo(registro.custo_mao_obra));
    setCustoDeslocamento(dinheiroCampo(registro.custo_deslocamento));
    setCustoIndireto(dinheiroCampo(registro.custo_indireto));
    setDescontoTipo(registro.desconto_tipo === "percentual" ? "percentual" : "valor");
    setDescontoValor(dinheiroCampo(registro.desconto_valor));

    const { data: itensData, error: erroItens } = await supabase
      .from("itens_orcamento")
      .select(
        "id, descricao, quantidade, unidade, valor_unitario, material_incluso, custo_material"
      )
      .eq("orcamento_id", docId)
      .order("ordem");

    if (erroItens) {
      setBloqueado(true);
      setErro("Não foi possível ler os itens deste documento. A edição foi bloqueada.");
      setCarregandoEdicao(false);
      return;
    }

    setItensCarregados(true);
    setItens(normalizarItens(itensData));

    const { data: imgs, error: erroImgs } = await supabase
      .from("orcamento_imagens")
      .select("url, descricao")
      .eq("orcamento_id", docId)
      .order("ordem");

    if (erroImgs) {
      setFotosCarregadas(false);
      setFotos([]);
    } else {
      setFotosCarregadas(true);
      setFotos(
        (imgs || []).map((f) => ({
          url: f.url as string,
          descricao: (f.descricao as string) || "",
        }))
      );
    }

    setCarregandoEdicao(false);
  }

  const totalItens = itens.reduce(
    (s, i) => s + paraNumero(i.quantidade) * paraNumero(i.valor_unitario),
    0
  );

  const custoMaterialItens = itens.reduce(
    (s, i) => s + (i.material_incluso ? paraNumero(i.custo_material) : 0),
    0
  );

  const outrosCustos =
    paraNumero(custoMaoObra) +
    paraNumero(custoDeslocamento) +
    paraNumero(custoIndireto);

  const custoTotal = custoMaterialItens + outrosCustos;
  const precoCliente = totalItens > 0 ? totalItens : custoTotal;
  const descontoBruto = paraNumero(descontoValor);
  const descontoAplicado =
    descontoTipo === "percentual"
      ? Math.min((precoCliente * descontoBruto) / 100, precoCliente)
      : Math.min(descontoBruto, precoCliente);
  const totalComDesconto = precoCliente - descontoAplicado;
  const lucro = totalComDesconto - custoTotal;
  const margemReal = totalComDesconto > 0 ? (lucro / totalComDesconto) * 100 : 0;
  const margemBaixa = totalComDesconto > 0 && margemReal < 20;

  function atualizarItem(
    index: number,
    campo: keyof Item,
    valor: string | boolean
  ) {
    const novos = [...itens];
    novos[index] = { ...novos[index], [campo]: valor };
    setItens(novos);
  }

  function adicionarItem() {
    setItens([...itens, itemVazio()]);
  }

  function removerItem(index: number) {
    if (itens.length === 1) return;
    setItens(itens.filter((_, i) => i !== index));
  }

  async function enviarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files || []);
    if (arquivos.length === 0) return;

    setErro("");

    if (fotos.length + arquivos.length > 4) {
      setErro("Máximo de 4 fotos por documento.");
      return;
    }

    setEnviandoFoto(true);

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) {
      router.push("/login");
      return;
    }

    const novas: Foto[] = [];

    for (const arquivo of arquivos) {
      if (!arquivo.type.startsWith("image/")) {
        setErro("Todos os arquivos precisam ser imagens.");
        setEnviandoFoto(false);
        return;
      }
      if (arquivo.size > 8 * 1024 * 1024) {
        setErro("Cada foto precisa ter no máximo 8 MB.");
        setEnviandoFoto(false);
        return;
      }

      const extensao = arquivo.name.split(".").pop() || "jpg";
      const caminho = `${userId}/doc-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${extensao}`;

      const { error: erroUpload } = await supabase.storage
        .from("logos")
        .upload(caminho, arquivo, { upsert: false });

      if (erroUpload) {
        setErro(erroUpload.message);
        setEnviandoFoto(false);
        return;
      }

      const { data: publica } = supabase.storage.from("logos").getPublicUrl(caminho);
      novas.push({ url: publica.publicUrl, descricao: "" });
    }

    setFotos([...fotos, ...novas]);
    setEnviandoFoto(false);
    if (inputFoto.current) inputFoto.current.value = "";
  }

  function removerFoto(url: string) {
    setFotos(fotos.filter((f) => f.url !== url));
  }

  function atualizarDescricaoFoto(url: string, descricao: string) {
    setFotos((lista) =>
      lista.map((f) => (f.url === url ? { ...f, descricao } : f))
    );
  }

  function registroItem(item: Item, idx: number, docId: string) {
    return {
      orcamento_id: docId,
      descricao: item.descricao.trim(),
      quantidade: paraNumero(item.quantidade),
      unidade: item.unidade.trim() || "un",
      valor_unitario: paraNumero(item.valor_unitario),
      valor_total: paraNumero(item.quantidade) * paraNumero(item.valor_unitario),
      material_incluso: item.material_incluso,
      custo_material: item.material_incluso ? paraNumero(item.custo_material) : 0,
      ordem: idx,
    };
  }

  function destinoFinal(tipoFinal: Tipo, docId: string) {
    if (ehEdicao) return `/orcamentos/${docId}`;
    if (tipoFinal === "pre") return "/orcamentos/lista?aba=pre";
    if (tipoFinal === "os") return "/orcamentos/lista?aba=os";
    return "/orcamentos/lista";
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (ehEdicao && bloqueado) {
      setErro("A edição está bloqueada porque o documento não foi lido corretamente.");
      return;
    }

    if (!clienteId) {
      setErro("Selecione o cliente.");
      return;
    }
    if (!titulo.trim()) {
      setErro("Preencha o título do documento.");
      return;
    }

    const itensValidos = itens.filter((i) => i.descricao.trim());
    if (itensValidos.length === 0) {
      setErro("Adicione pelo menos um item com descrição.");
      return;
    }

    const itemSemValor = itensValidos.find(
      (i) => paraNumero(i.valor_unitario) <= 0
    );
    if (itemSemValor) {
      setErro(
        `Informe o valor unitário do item "${itemSemValor.descricao.trim()}".`
      );
      return;
    }

    setSalvando(true);

    function falhar(mensagem: string) {
      setSalvando(false);
      setErro(mensagem);
    }

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) {
      router.push("/login");
      return;
    }

    const dadosBase = {
      user_id: userId,
      cliente_id: clienteId,
      titulo: titulo.trim(),
      descricao: escopo.trim() || null,
      escopo: escopo.trim() || null,
      custo_material: Number(custoMaterialItens.toFixed(2)),
      custo_mao_obra: paraNumero(custoMaoObra),
      custo_deslocamento: paraNumero(custoDeslocamento),
      custo_indireto: paraNumero(custoIndireto),
      custo_interno: Number(custoTotal.toFixed(2)),
      margem_percentual: Number(margemReal.toFixed(2)),
      valor_total: Number(totalComDesconto.toFixed(2)),
      desconto_tipo: descontoAplicado > 0 ? descontoTipo : null,
      desconto_valor: descontoAplicado > 0 ? descontoBruto : 0,
      validade_dias: paraNumero(validade) || 15,
      prazo_execucao: prazoExecucao.trim() || null,
      forma_pagamento: formaPagamento.trim() || null,
      garantia: garantia.trim() || null,
      tipo,
    };

    let docId = idEdicao;

    if (ehEdicao) {
      const { error } = await supabase
        .from("orcamentos")
        .update(dadosBase as never)
        .eq("id", idEdicao);

      if (error) {
        falhar(error.message);
        return;
      }

      if (itensCarregados) {
        const { data: existentes, error: erroExistentes } = await supabase
          .from("itens_orcamento")
          .select("id")
          .eq("orcamento_id", idEdicao);

        if (erroExistentes) {
          falhar(erroExistentes.message);
          return;
        }

        const idsExistentes = (existentes ?? []).map((r) => r.id as string);
        const idsMantidos = itensValidos
          .map((i) => i.id)
          .filter((v): v is string => !!v);
        const idsRemover = idsExistentes.filter((id) => !idsMantidos.includes(id));

        if (idsRemover.length > 0) {
          const { error: erroRemover } = await supabase
            .from("itens_orcamento")
            .delete()
            .in("id", idsRemover);
          if (erroRemover) {
            falhar(erroRemover.message);
            return;
          }
        }

        for (let idx = 0; idx < itensValidos.length; idx++) {
          const item = itensValidos[idx];
          const registro = registroItem(item, idx, idEdicao);

          if (item.id) {
            const { error } = await supabase
              .from("itens_orcamento")
              .update(registro)
              .eq("id", item.id);
            if (error) {
              falhar(error.message);
              return;
            }
          } else {
            const { error } = await supabase
              .from("itens_orcamento")
              .insert(registro);
            if (error) {
              falhar(error.message);
              return;
            }
          }
        }
      }

      if (fotosCarregadas) {
        const { data: existentesFotos, error: erroFotosAtuais } = await supabase
          .from("orcamento_imagens")
          .select("id, url")
          .eq("orcamento_id", idEdicao);

        if (erroFotosAtuais) {
          falhar(erroFotosAtuais.message);
          return;
        }

        const listaAtual = existentesFotos ?? [];
        const urlsAtuais = fotos.map((f) => f.url);
        const removerFotos = listaAtual
          .filter((f) => !urlsAtuais.includes(f.url as string))
          .map((f) => f.id as string);

        if (removerFotos.length > 0) {
          const { error } = await supabase
            .from("orcamento_imagens")
            .delete()
            .in("id", removerFotos);
          if (error) {
            falhar(error.message);
            return;
          }
        }

        for (let idx = 0; idx < fotos.length; idx++) {
          const foto = fotos[idx];
          const existente = listaAtual.find((f) => f.url === foto.url);

          if (existente) {
            const { error } = await supabase
              .from("orcamento_imagens")
              .update({ descricao: foto.descricao.trim() || null, ordem: idx })
              .eq("id", existente.id);
            if (error) {
              falhar(error.message);
              return;
            }
          } else {
            const { error } = await supabase
              .from("orcamento_imagens")
              .insert({
                orcamento_id: idEdicao,
                url: foto.url,
                descricao: foto.descricao.trim() || null,
                ordem: idx,
              });
            if (error) {
              falhar(error.message);
              return;
            }
          }
        }
      }

      setSalvando(false);
      router.push(`/orcamentos/${idEdicao}`);
      return;
    }

    let numero: number | null = null;
    const ano = new Date().getFullYear();

    if (tipo === "os") {
      const { data: numeroData, error: erroNumero } = await supabase.rpc(
        "proximo_numero_os",
        { p_user_id: userId }
      );
      if (erroNumero) {
        falhar(erroNumero.message);
        return;
      }
      numero = Number(numeroData) || 1;
    }

    const { data: doc, error } = await supabase
      .from("orcamentos")
      .insert({ ...dadosBase, numero, ano, status: "pendente" } as never)
      .select()
      .single();

    if (error || !doc) {
      falhar(error?.message || "Erro ao salvar o documento.");
      return;
    }

    docId = doc.id;

    const { error: erroItens } = await supabase
      .from("itens_orcamento")
      .insert(itensValidos.map((i, idx) => registroItem(i, idx, docId)));

    if (erroItens) {
      falhar(erroItens.message);
      return;
    }

    if (fotos.length > 0) {
      const { error: erroFotos } = await supabase
        .from("orcamento_imagens")
        .insert(
          fotos.map((foto, idx) => ({
            orcamento_id: docId,
            url: foto.url,
            descricao: foto.descricao.trim() || null,
            ordem: idx,
          }))
        );

      if (erroFotos) {
        falhar(erroFotos.message);
        return;
      }
    }

    localStorage.removeItem(CHAVE_RASCUNHO);
    setTemRascunho(false);
    setSalvoEm(null);
    setSalvando(false);
    router.push(destinoFinal(tipo, docId));
  }

  const campo =
    "w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-base text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]";

  const moeda = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const rotuloTipo =
    tipo === "os" ? "ordem de serviço" : tipo === "pre" ? "pré-orçamento" : "orçamento";

  const tituloTela = ehEdicao
    ? `Editar ${rotuloTipo}`
    : tipo === "os"
    ? "Nova ordem de serviço"
    : tipo === "pre"
    ? "Novo pré-orçamento"
    : "Novo orçamento";

  const subtituloTela = ehEdicao
    ? "Os dados salvos estão carregados abaixo. Nada é apagado até você clicar em salvar."
    : "Escolha o tipo no topo e preencha. Os três usam os mesmos campos — só o título muda.";

  if (carregandoEdicao) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
        <p className="text-base text-[#5A5A5A]">Carregando documento...</p>
      </div>
    );
  }

  if (ehEdicao && bloqueado) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="text-lg font-semibold text-[#1A1A1A] mb-2">
            Não foi possível abrir para edição
          </p>
          <p className="text-base text-[#5A5A5A] mb-5">{erro}</p>
          <Link
            href={`/orcamentos/${idEdicao}`}
            className="inline-block bg-[#C2410C] text-white text-base font-medium px-4 py-2.5 rounded-lg hover:bg-[#9A3412] transition"
          >
            Voltar para o documento
          </Link>
        </div>
      </div>
    );
  }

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
            href={ehEdicao ? `/orcamentos/${idEdicao}` : "/dashboard"}
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C] transition"
          >
            {ehEdicao ? "Voltar ao documento" : "Voltar ao painel"}
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">{tituloTela}</h1>
        <p className="text-base text-[#5A5A5A] mb-4">{subtituloTela}</p>

        {!ehEdicao && (
          <div className="grid grid-cols-3 gap-2 mb-5">
            {TIPOS.map((t) => (
              <button
                key={t.valor}
                type="button"
                onClick={() => setTipo(t.valor)}
                className={`text-base font-medium py-2.5 rounded-lg border transition ${
                  tipo === t.valor
                    ? "bg-[#FDF0E8] border-[#C2410C] text-[#C2410C]"
                    : "bg-white border-[#D9D2C8] text-[#5A5A5A] hover:border-[#C2410C]"
                }`}
              >
                {t.rotulo}
              </button>
            ))}
          </div>
        )}

        {!ehEdicao && origem && (
          <div className="flex flex-wrap items-center gap-3 bg-[#FDF8F2] border border-[#E7D7C6] rounded-lg px-4 py-2.5 mb-5">
            <p className="text-base text-[#8A5A32]">
              Cliente trazido do orçamento{" "}
              <strong>{origem.titulo}</strong>. Preencha aqui só o serviço extra.
            </p>
            <button
              type="button"
              onClick={() => setOrigem(null)}
              className="text-sm font-medium text-[#C2410C] hover:underline"
            >
              Trocar cliente
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 mb-6 min-h-[26px]">
          {ehEdicao && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A5A32] bg-[#FDF8F2] border border-[#E7D7C6] px-2.5 py-1 rounded-full">
              Modo edição · {rotuloTipo}
            </span>
          )}
          {!ehEdicao && temRascunho && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-green-700 bg-green-50 border border-green-200 px-2.5 py-1 rounded-full">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
              Rascunho salvo{salvoEm ? ` às ${salvoEm}` : ""}
            </span>
          )}
          {!ehEdicao && (temRascunho || salvoEm) && (
            <button
              type="button"
              onClick={limparRascunho}
              className="text-sm text-[#5A5A5A] hover:text-red-600 underline"
            >
              Limpar rascunho
            </button>
          )}
        </div>

        {avisoLeitura && (
          <p className="text-base text-[#8A5A32] bg-[#FDF8F2] border border-[#E7D7C6] rounded-lg px-4 py-2.5 mb-4">
            {avisoLeitura}
          </p>
        )}

        <form onSubmit={salvar} className="space-y-5">
          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Dados do serviço</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Quem é o cliente e qual serviço você vai executar.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Título do {rotuloTipo} *
                </label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder={
                    tipo === "os"
                      ? "Ex: Troca de tubulação não prevista no banheiro"
                      : "Ex: Reforma completa do banheiro"
                  }
                  className={campo}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Um nome curto que identifique o serviço. Aparece no topo do PDF.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                    Cliente *
                  </label>
                  <select
                    value={clienteId}
                    onChange={(e) => setClienteId(e.target.value)}
                    className={campo}
                  >
                    <option value="">Selecione o cliente</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                  {clientes.length === 0 ? (
                    <p className="text-sm text-[#C2410C] mt-1">
                      Nenhum cliente cadastrado.{" "}
                      <Link href="/clientes" className="underline font-medium">
                        Cadastrar cliente
                      </Link>
                    </p>
                  ) : (
                    <p className="text-sm text-[#5A5A5A] mt-1">
                      Obrigatório. Os dados do cadastro vão no PDF.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                    Validade (dias)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={validade}
                    onChange={(e) => setValidade(e.target.value)}
                    placeholder="15"
                    className={campo}
                  />
                  <p className="text-sm text-[#5A5A5A] mt-1">
                    Quantos dias o preço vale. O padrão é 15.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Escopo do serviço
                </label>
                <textarea
                  value={escopo}
                  onChange={(e) => setEscopo(e.target.value)}
                  rows={6}
                  placeholder={"Descreva tudo que está incluso. Ex:\n- Demolição do revestimento antigo\n- Troca da tubulação de água e esgoto\n- Impermeabilização do box\n- Assentamento de 24 m² de porcelanato\n- Instalação de louças e metais"}
                  className={`${campo} resize-none`}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Liste item por item o que está incluso. Quanto mais detalhado, menos discussão depois da entrega.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Itens</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              O que o cliente está pagando. O valor unitário é o preço que ele vê.
            </p>

            <div className="space-y-3">
              {itens.map((item, i) => {
                const totalItem =
                  paraNumero(item.quantidade) * paraNumero(item.valor_unitario);
                return (
                  <div key={item.id ?? `novo-${i}`} className="border border-[#F2EDE6] rounded-lg p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-base font-semibold text-[#1A1A1A]">
                        Item {i + 1}
                      </span>
                      {itens.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removerItem(i)}
                          className="text-sm font-medium text-[#5A5A5A] hover:text-red-600"
                        >
                          Remover item
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                        Descrição do item
                      </label>
                      <input
                        type="text"
                        value={item.descricao}
                        onChange={(e) => atualizarItem(i, "descricao", e.target.value)}
                        placeholder="Ex: Assentamento de porcelanato retificado"
                        className={campo}
                      />
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-3">
                        <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                          Quantidade
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.quantidade}
                          onChange={(e) => atualizarItem(i, "quantidade", e.target.value)}
                          placeholder="1"
                          className={campo}
                        />
                      </div>
                      <div className="col-span-3">
                        <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                          Unidade
                        </label>
                        <input
                          type="text"
                          value={item.unidade}
                          onChange={(e) => atualizarItem(i, "unidade", e.target.value)}
                          placeholder="m², un, dia"
                          className={campo}
                        />
                      </div>
                      <div className="col-span-6">
                        <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                          Valor unitário (R$) *
                        </label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={item.valor_unitario}
                          onChange={(e) =>
                            atualizarItem(i, "valor_unitario", e.target.value)
                          }
                          placeholder="Ex: 120,00"
                          className={campo}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-6">
                        <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                          Este item inclui material?
                        </label>
                        <select
                          value={item.material_incluso ? "sim" : "nao"}
                          onChange={(e) =>
                            atualizarItem(i, "material_incluso", e.target.value === "sim")
                          }
                          className={campo}
                        >
                          <option value="sim">Sim, material incluso</option>
                          <option value="nao">Não, só mão de obra</option>
                        </select>
                      </div>
                      {item.material_incluso && (
                        <div className="col-span-6">
                          <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                            Quanto você gastou de material (R$)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={item.custo_material}
                            onChange={(e) =>
                              atualizarItem(i, "custo_material", e.target.value)
                            }
                            placeholder="Ex: 45,00"
                            className={campo}
                          />
                          <p className="text-sm text-[#5A5A5A] mt-1">
                            Custo interno. Não aparece no PDF.
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-[#F2EDE6]">
                      <span className="text-sm text-[#5A5A5A]">
                        Quantidade × valor unitário
                      </span>
                      <strong className="text-base text-[#1A1A1A]">{moeda(totalItem)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={adicionarItem}
              className="mt-3 text-base font-medium text-[#C2410C] hover:underline"
            >
              + Adicionar outro item
            </button>

            <div className="mt-4 pt-3 border-t border-[#F2EDE6] flex justify-between text-base">
              <span className="text-[#5A5A5A]">Soma dos itens</span>
              <strong className="text-[#1A1A1A]">{moeda(totalItens)}</strong>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Custos internos</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              O que você paga e o cliente não vê. Deixe em branco se não houver.
            </p>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                  Mão de obra (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={custoMaoObra}
                  onChange={(e) => setCustoMaoObra(e.target.value)}
                  placeholder="0,00"
                  className={campo}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                  Deslocamento (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={custoDeslocamento}
                  onChange={(e) => setCustoDeslocamento(e.target.value)}
                  placeholder="0,00"
                  className={campo}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">
                  Custo indireto (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={custoIndireto}
                  onChange={(e) => setCustoIndireto(e.target.value)}
                  placeholder="0,00"
                  className={campo}
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                4
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Resultado</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Calculado automaticamente. Confira antes de salvar.
            </p>

            <div className="space-y-1 text-base">
              <div className="flex justify-between text-[#5A5A5A]">
                <span>Material dos itens</span>
                <span>{moeda(custoMaterialItens)}</span>
              </div>
              <div className="flex justify-between text-[#5A5A5A]">
                <span>Outros custos internos</span>
                <span>{moeda(outrosCustos)}</span>
              </div>
              <div className="flex justify-between font-medium text-[#1A1A1A] pt-2 border-t border-[#F2EDE6]">
                <span>Custo total</span>
                <span>{moeda(custoTotal)}</span>
              </div>
              <div className="flex justify-between text-xl font-bold text-[#1A1A1A] pt-2">
                <span>Preço ao cliente</span>
                <span>{moeda(precoCliente)}</span>
              </div>
              <div
                className={`flex justify-between font-medium pt-1 ${
                  lucro >= 0 ? "text-green-700" : "text-red-600"
                }`}
              >
                <span>Lucro real</span>
                <span>{moeda(lucro)}</span>
              </div>
              <div
                className={`flex justify-between font-medium ${
                  margemBaixa ? "text-red-600" : "text-green-700"
                }`}
              >
                <span>Margem real</span>
                <span>{margemReal.toFixed(1)}%</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#F2EDE6]">
              <p className="text-base font-semibold text-[#1A1A1A] mb-2">
                Desconto para o cliente
              </p>
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-5">
                  <select
                    value={descontoTipo}
                    onChange={(e) =>
                      setDescontoTipo(e.target.value as "valor" | "percentual")
                    }
                    className={campo}
                  >
                    <option value="valor">Valor em R$</option>
                    <option value="percentual">Percentual %</option>
                  </select>
                </div>
                <div className="col-span-7">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={descontoValor}
                    onChange={(e) => setDescontoValor(e.target.value)}
                    placeholder={descontoTipo === "percentual" ? "Ex: 10" : "Ex: 160,00"}
                    className={campo}
                  />
                </div>
              </div>
              <p className="text-sm text-[#5A5A5A] mt-1">
                Aparece no PDF como Subtotal, Desconto e Total. Deixe vazio se não houver.
              </p>
            </div>

            {descontoAplicado > 0 && (
              <div className="mt-3 bg-[#FDFBF8] border border-[#EDE7DF] rounded-lg px-3 py-2 space-y-1 text-base">
                <div className="flex justify-between text-[#5A5A5A]">
                  <span>Subtotal</span>
                  <span>{moeda(precoCliente)}</span>
                </div>
                <div className="flex justify-between text-[#C2410C]">
                  <span>Desconto</span>
                  <span>- {moeda(descontoAplicado)}</span>
                </div>
                <div className="flex justify-between font-bold text-[#1A1A1A] pt-1 border-t border-[#EDE7DF]">
                  <span>Total ao cliente</span>
                  <span>{moeda(totalComDesconto)}</span>
                </div>
              </div>
            )}

            {margemBaixa && (
              <div className="mt-3 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                <p className="text-base text-red-700 font-medium">
                  Margem abaixo de 20%. Revise o preço ou reduza o custo antes de enviar.
                </p>
              </div>
            )}
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                5
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Condições</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              As regras do combinado. Tudo isso aparece no PDF.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Prazo de execução
                </label>
                <input
                  type="text"
                  value={prazoExecucao}
                  onChange={(e) => setPrazoExecucao(e.target.value)}
                  placeholder="Ex: 15 dias úteis após a aprovação"
                  className={campo}
                />
              </div>
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Forma de pagamento
                </label>
                <input
                  type="text"
                  value={formaPagamento}
                  onChange={(e) => setFormaPagamento(e.target.value)}
                  placeholder="Ex: 50% na aprovação e 50% na entrega"
                  className={campo}
                />
              </div>
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Garantia
                </label>
                <input
                  type="text"
                  value={garantia}
                  onChange={(e) => setGarantia(e.target.value)}
                  placeholder="Ex: 90 dias para defeitos de execução"
                  className={campo}
                />
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                6
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Fotos do serviço</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Até 4 fotos. A descrição de cada uma sai embaixo da imagem no PDF.
            </p>

            <div className="grid grid-cols-2 gap-3">
              {fotos.map((foto, idx) => (
                <div key={foto.url} className="border border-[#EDE7DF] rounded-lg overflow-hidden">
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={foto.url}
                      alt={`Foto ${idx + 1}`}
                      className="w-full aspect-square object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removerFoto(foto.url)}
                      className="absolute top-2 right-2 bg-white/90 text-sm font-medium text-[#5A5A5A] px-2 py-1 rounded hover:text-red-600"
                    >
                      Remover
                    </button>
                  </div>
                  <div className="p-2">
                    <input
                      type="text"
                      value={foto.descricao}
                      onChange={(e) => atualizarDescricaoFoto(foto.url, e.target.value)}
                      placeholder={`Descrição da foto ${idx + 1}`}
                      maxLength={80}
                      className="w-full border border-[#D9D2C8] rounded-md px-2 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                </div>
              ))}

              {fotos.length < 4 && (
                <button
                  type="button"
                  onClick={() => inputFoto.current?.click()}
                  disabled={enviandoFoto}
                  className="aspect-square border-2 border-dashed border-[#D9D2C8] rounded-lg flex flex-col items-center justify-center hover:border-[#C2410C] transition disabled:opacity-60"
                >
                  <span className="text-2xl text-[#C2410C]">+</span>
                  <span className="text-sm text-[#5A5A5A] mt-1">
                    {enviandoFoto ? "Enviando..." : "Adicionar foto"}
                  </span>
                </button>
              )}
            </div>

            <input
              ref={inputFoto}
              type="file"
              accept="image/*"
              multiple
              onChange={enviarFoto}
              className="hidden"
            />
          </section>

          {erro && (
            <p className="text-base text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
              {erro}
            </p>
          )}

          <div className="flex gap-3">
            <Link
              href={ehEdicao ? `/orcamentos/${idEdicao}` : "/dashboard"}
              className="flex-1 text-center border border-[#D9D2C8] text-[#5A5A5A] text-base font-medium py-3 rounded-lg hover:bg-white transition"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={salvando}
              className="flex-1 bg-[#C2410C] text-white text-base font-medium py-3 rounded-lg hover:bg-[#9A3412] transition disabled:opacity-60"
            >
              {salvando
                ? "Salvando..."
                : ehEdicao
                ? "Salvar alterações"
                : `Salvar ${rotuloTipo}`}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
