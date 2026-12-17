"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";

type ClienteDados = {
  id: string;
  nome: string;
  telefone: string | null;
  documento: string | null;
  endereco: string | null;
};

type ClienteFinal = {
  id: string | null;
  nome: string;
  telefone: string | null;
  documento: string | null;
  endereco: string | null;
};

type Orcamento = {
  id: string;
  titulo: string;
  valor_total: number;
  clientes: ClienteDados | null;
};

type Foto = { url: string; descricao: string };

const CHAVE_RASCUNHO = "orcapro:os-nova";

type Rascunho = {
  orcamentoId: string;
  titulo: string;
  usarClienteDoOrcamento: boolean;
  modoCliente: "cadastrado" | "avulso";
  clienteId: string;
  clienteNome: string;
  clienteTelefone: string;
  clienteDocumento: string;
  clienteEndereco: string;
  contratempo: string;
  servicoExtra: string;
  valorExtra: string;
  descontoTipo: "valor" | "percentual";
  descontoValor: string;
  prazoExtra: string;
  formaPagamento: string;
  fotos: Foto[];
};

const OS_COMPLETO =
  "id, orcamento_id, numero, ano, titulo, cliente_id, cliente_nome, cliente_telefone, cliente_documento, cliente_endereco, contratempo, servico_extra, valor_extra, desconto_tipo, desconto_valor, valor_final, prazo_extra, forma_pagamento, status, created_at";

const OS_MINIMO = "id, numero, ano, titulo, valor_final";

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

function NovaOsConteudo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputFoto = useRef<HTMLInputElement>(null);
  const restaurado = useRef(false);

  const [idEdicao, setIdEdicao] = useState("");
  const [carregandoEdicao, setCarregandoEdicao] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);
  const [avisoLeitura, setAvisoLeitura] = useState("");
  const [fotosCarregadas, setFotosCarregadas] = useState(true);

  const [orcamentos, setOrcamentos] = useState<Orcamento[]>([]);
  const [clientes, setClientes] = useState<ClienteDados[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  const [orcamentoId, setOrcamentoId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [usarClienteDoOrcamento, setUsarClienteDoOrcamento] = useState(true);
  const [modoCliente, setModoCliente] = useState<"cadastrado" | "avulso">(
    "cadastrado"
  );
  const [clienteId, setClienteId] = useState("");
  const [clienteNome, setClienteNome] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [clienteDocumento, setClienteDocumento] = useState("");
  const [clienteEndereco, setClienteEndereco] = useState("");
  const [contratempo, setContratempo] = useState("");
  const [servicoExtra, setServicoExtra] = useState("");
  const [valorExtra, setValorExtra] = useState("");
  const [descontoTipo, setDescontoTipo] = useState<"valor" | "percentual">("valor");
  const [descontoValor, setDescontoValor] = useState("");
  const [prazoExtra, setPrazoExtra] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  const [rascunhoPronto, setRascunhoPronto] = useState(false);
  const [temRascunho, setTemRascunho] = useState(false);
  const [salvoEm, setSalvoEm] = useState<string | null>(null);

  const ehEdicao = idEdicao !== "";

  useEffect(() => {
    if (restaurado.current) return;
    restaurado.current = true;

    carregarDados();

    const id = searchParams.get("id") || "";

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
        if (typeof r.orcamentoId === "string") setOrcamentoId(r.orcamentoId);
        if (typeof r.titulo === "string") setTitulo(r.titulo);
        if (typeof r.usarClienteDoOrcamento === "boolean")
          setUsarClienteDoOrcamento(r.usarClienteDoOrcamento);
        if (r.modoCliente === "cadastrado" || r.modoCliente === "avulso")
          setModoCliente(r.modoCliente);
        if (typeof r.clienteId === "string") setClienteId(r.clienteId);
        if (typeof r.clienteNome === "string") setClienteNome(r.clienteNome);
        if (typeof r.clienteTelefone === "string")
          setClienteTelefone(r.clienteTelefone);
        if (typeof r.clienteDocumento === "string")
          setClienteDocumento(r.clienteDocumento);
        if (typeof r.clienteEndereco === "string")
          setClienteEndereco(r.clienteEndereco);
        if (typeof r.contratempo === "string") setContratempo(r.contratempo);
        if (typeof r.servicoExtra === "string") setServicoExtra(r.servicoExtra);
        if (typeof r.valorExtra === "string") setValorExtra(r.valorExtra);
        if (r.descontoTipo === "valor" || r.descontoTipo === "percentual")
          setDescontoTipo(r.descontoTipo);
        if (typeof r.descontoValor === "string")
          setDescontoValor(r.descontoValor);
        if (typeof r.prazoExtra === "string") setPrazoExtra(r.prazoExtra);
        if (typeof r.formaPagamento === "string")
          setFormaPagamento(r.formaPagamento);
        setFotos(leituraFotos(r.fotos));
        setTemRascunho(true);
      }
    } catch {
      localStorage.removeItem(CHAVE_RASCUNHO);
    }

    const idDaUrl = searchParams.get("orcamento");
    if (idDaUrl) {
      setOrcamentoId(idDaUrl);
      setUsarClienteDoOrcamento(true);
    }

    setRascunhoPronto(true);
  }, [searchParams]);

  useEffect(() => {
    if (!rascunhoPronto) return;
    if (ehEdicao) return;

    const temConteudo =
      orcamentoId.trim() !== "" ||
      titulo.trim() !== "" ||
      clienteId.trim() !== "" ||
      clienteNome.trim() !== "" ||
      clienteTelefone.trim() !== "" ||
      clienteDocumento.trim() !== "" ||
      clienteEndereco.trim() !== "" ||
      contratempo.trim() !== "" ||
      servicoExtra.trim() !== "" ||
      valorExtra.trim() !== "" ||
      descontoValor.trim() !== "" ||
      prazoExtra.trim() !== "" ||
      formaPagamento.trim() !== "" ||
      fotos.length > 0;

    const timer = setTimeout(() => {
      try {
        if (!temConteudo) {
          localStorage.removeItem(CHAVE_RASCUNHO);
          setTemRascunho(false);
          setSalvoEm(null);
          return;
        }
        const dados: Rascunho = {
          orcamentoId,
          titulo,
          usarClienteDoOrcamento,
          modoCliente,
          clienteId,
          clienteNome,
          clienteTelefone,
          clienteDocumento,
          clienteEndereco,
          contratempo,
          servicoExtra,
          valorExtra,
          descontoTipo,
          descontoValor,
          prazoExtra,
          formaPagamento,
          fotos,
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
    orcamentoId,
    titulo,
    usarClienteDoOrcamento,
    modoCliente,
    clienteId,
    clienteNome,
    clienteTelefone,
    clienteDocumento,
    clienteEndereco,
    contratempo,
    servicoExtra,
    valorExtra,
    descontoTipo,
    descontoValor,
    prazoExtra,
    formaPagamento,
    fotos,
  ]);

  function limparRascunho() {
    if (!confirm("Apagar o rascunho e começar uma OS do zero?")) return;
    localStorage.removeItem(CHAVE_RASCUNHO);
    setOrcamentoId("");
    setTitulo("");
    setUsarClienteDoOrcamento(true);
    setModoCliente("cadastrado");
    setClienteId("");
    setClienteNome("");
    setClienteTelefone("");
    setClienteDocumento("");
    setClienteEndereco("");
    setContratempo("");
    setServicoExtra("");
    setValorExtra("");
    setDescontoTipo("valor");
    setDescontoValor("");
    setPrazoExtra("");
    setFormaPagamento("");
    setFotos([]);
    setTemRascunho(false);
    setSalvoEm(null);
    setErro("");
  }

  async function carregarDados() {
    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) {
      router.push("/login");
      return;
    }

    const { data: orcs } = await supabase
      .from("orcamentos")
      .select(
        "id, titulo, valor_total, clientes(id, nome, telefone, documento, endereco)"
      )
      .order("created_at", { ascending: false });

    setOrcamentos((orcs as unknown as Orcamento[]) || []);

    const { data: clis } = await supabase
      .from("clientes")
      .select("id, nome, telefone, documento, endereco")
      .order("nome");

    setClientes((clis as unknown as ClienteDados[]) || []);
  }

  async function carregarParaEdicao(osId: string) {
    const { data: sessao } = await supabase.auth.getSession();
    if (!sessao.session) {
      router.push("/login");
      return;
    }

    let registro: Record<string, unknown> | null = null;
    let parcial = false;

    for (const campos of [OS_COMPLETO, OS_MINIMO]) {
      const { data, error } = await supabase
        .from("ordens_servico")
        .select(campos)
        .eq("id", osId)
        .single();

      if (!error && data) {
        registro = data as unknown as Record<string, unknown>;
        parcial = campos !== OS_COMPLETO;
        break;
      }
    }

    if (!registro) {
      setBloqueado(true);
      setErro(
        "Não foi possível ler esta ordem de serviço. A edição foi bloqueada para não apagar nada."
      );
      setCarregandoEdicao(false);
      return;
    }

    setAvisoLeitura(
      parcial
        ? "Alguns campos não puderam ser lidos do banco. Confira os valores antes de salvar."
        : ""
    );

    setOrcamentoId(texto(registro.orcamento_id));
    setTitulo(texto(registro.titulo));
    setContratempo(texto(registro.contratempo));
    setServicoExtra(texto(registro.servico_extra));
    setValorExtra(dinheiroCampo(registro.valor_extra));
    setPrazoExtra(texto(registro.prazo_extra));
    setFormaPagamento(texto(registro.forma_pagamento));
    setDescontoTipo(
      registro.desconto_tipo === "percentual" ? "percentual" : "valor"
    );
    setDescontoValor(dinheiroCampo(registro.desconto_valor));

    const idClienteSalvo = texto(registro.cliente_id);
    const nomeSalvo = texto(registro.cliente_nome);

    setClienteId(idClienteSalvo);
    setClienteNome(nomeSalvo);
    setClienteTelefone(texto(registro.cliente_telefone));
    setClienteDocumento(texto(registro.cliente_documento));
    setClienteEndereco(texto(registro.cliente_endereco));

    if (idClienteSalvo) {
      setModoCliente("cadastrado");
    } else if (nomeSalvo) {
      setModoCliente("avulso");
    } else {
      setModoCliente("cadastrado");
    }

    setUsarClienteDoOrcamento(false);

    const { data: imgs, error: erroImgs } = await supabase
      .from("ordem_servico_imagens")
      .select("url, descricao")
      .eq("ordem_servico_id", osId)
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

  const vinculado = orcamentoId !== "";
  const orcamentoEscolhido = orcamentos.find((o) => o.id === orcamentoId);
  const clienteDoOrcamento = orcamentoEscolhido?.clientes ?? null;
  const usarDoOrcamento =
    vinculado && !!clienteDoOrcamento && usarClienteDoOrcamento;

  const clienteEscolhido = clientes.find((c) => c.id === clienteId);

  const clienteFinal: ClienteFinal | null =
    usarDoOrcamento && clienteDoOrcamento
      ? {
          id: clienteDoOrcamento.id,
          nome: clienteDoOrcamento.nome,
          telefone: clienteDoOrcamento.telefone,
          documento: clienteDoOrcamento.documento,
          endereco: clienteDoOrcamento.endereco,
        }
      : modoCliente === "cadastrado" && clienteEscolhido
      ? {
          id: clienteEscolhido.id,
          nome: clienteEscolhido.nome,
          telefone: clienteEscolhido.telefone,
          documento: clienteEscolhido.documento,
          endereco: clienteEscolhido.endereco,
        }
      : modoCliente === "avulso" && clienteNome.trim()
      ? {
          id: null,
          nome: clienteNome.trim(),
          telefone: clienteTelefone.trim() || null,
          documento: clienteDocumento.trim() || null,
          endereco: clienteEndereco.trim() || null,
        }
      : null;

  const bruto = paraNumero(valorExtra);
  const descontoAplicado =
    descontoTipo === "percentual"
      ? Math.min((bruto * paraNumero(descontoValor)) / 100, bruto)
      : Math.min(paraNumero(descontoValor), bruto);
  const valorFinal = bruto - descontoAplicado;

  async function enviarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivos = Array.from(e.target.files || []);
    if (arquivos.length === 0) return;

    setErro("");

    if (fotos.length + arquivos.length > 4) {
      setErro("Máximo de 4 fotos por ordem de serviço.");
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
      const caminho = `${userId}/os-${Date.now()}-${Math.random()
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

  async function sincronizarFotos(osId: string) {
    if (!fotosCarregadas) return null;

    const { data: existentes, error: erroExistentes } = await supabase
      .from("ordem_servico_imagens")
      .select("id, url")
      .eq("ordem_servico_id", osId);

    if (erroExistentes) return erroExistentes.message;

    const listaAtual = existentes ?? [];
    const urlsAtuais = fotos.map((f) => f.url);

    const remover = listaAtual
      .filter((f) => !urlsAtuais.includes(f.url as string))
      .map((f) => f.id as string);

    if (remover.length > 0) {
      const { error } = await supabase
        .from("ordem_servico_imagens")
        .delete()
        .in("id", remover);
      if (error) return error.message;
    }

    for (let idx = 0; idx < fotos.length; idx++) {
      const foto = fotos[idx];
      const existente = listaAtual.find((f) => f.url === foto.url);

      if (existente) {
        const { error } = await supabase
          .from("ordem_servico_imagens")
          .update({ descricao: foto.descricao.trim() || null, ordem: idx })
          .eq("id", existente.id);
        if (error) return error.message;
      } else {
        const { error } = await supabase
          .from("ordem_servico_imagens")
          .insert({
            ordem_servico_id: osId,
            url: foto.url,
            descricao: foto.descricao.trim() || null,
            ordem: idx,
          });
        if (error) return error.message;
      }
    }

    return null;
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (ehEdicao && bloqueado) {
      setErro("A edição está bloqueada porque a OS não foi lida corretamente.");
      return;
    }

    if (!titulo.trim()) {
      setErro("Preencha o título da ordem de serviço.");
      return;
    }
    if (!clienteFinal) {
      setErro(
        modoCliente === "cadastrado"
          ? "Selecione o cliente no cadastro ou use a opção sem cadastro."
          : "Informe o nome do cliente sem cadastro."
      );
      return;
    }
    if (!contratempo.trim()) {
      setErro("Descreva o contratempo que apareceu na obra.");
      return;
    }
    if (!servicoExtra.trim()) {
      setErro("Descreva o serviço extra que será executado.");
      return;
    }
    if (bruto <= 0) {
      setErro("Informe o valor extra do serviço.");
      return;
    }

    setSalvando(true);

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) {
      router.push("/login");
      return;
    }

    const corpo = {
      orcamento_id: vinculado ? orcamentoId : null,
      titulo: titulo.trim(),
      cliente_id: clienteFinal.id,
      cliente_nome: clienteFinal.nome,
      cliente_telefone: clienteFinal.telefone,
      cliente_documento: clienteFinal.documento,
      cliente_endereco: clienteFinal.endereco,
      contratempo: contratempo.trim(),
      servico_extra: servicoExtra.trim(),
      valor_extra: Number(bruto.toFixed(2)),
      desconto_tipo: descontoAplicado > 0 ? descontoTipo : null,
      desconto_valor: descontoAplicado > 0 ? paraNumero(descontoValor) : 0,
      valor_final: Number(valorFinal.toFixed(2)),
      prazo_extra: prazoExtra.trim() || null,
      forma_pagamento: formaPagamento.trim() || null,
    };

    if (ehEdicao) {
      const { error: erroOs } = await supabase
        .from("ordens_servico")
        .update(corpo)
        .eq("id", idEdicao);

      if (erroOs) {
        setSalvando(false);
        setErro(erroOs.message);
        return;
      }

      const erroFotos = await sincronizarFotos(idEdicao);

      if (erroFotos) {
        setSalvando(false);
        setErro(
          `A OS foi atualizada, mas as fotos falharam: ${erroFotos}`
        );
        return;
      }

      setSalvando(false);
      router.push(`/ordens-servico/${idEdicao}`);
      return;
    }

    const { data: numeroData, error: erroNumero } = await supabase.rpc(
      "proximo_numero_os",
      { p_user_id: userId }
    );

    if (erroNumero) {
      setSalvando(false);
      setErro(erroNumero.message);
      return;
    }

    const { data: os, error } = await supabase
      .from("ordens_servico")
      .insert({
        user_id: userId,
        numero: Number(numeroData) || 1,
        ano: new Date().getFullYear(),
        ...corpo,
      })
      .select()
      .single();

    if (error || !os) {
      setSalvando(false);
      setErro(error?.message || "Erro ao salvar a ordem de serviço.");
      return;
    }

    if (fotos.length > 0) {
      const { error: erroFotos } = await supabase
        .from("ordem_servico_imagens")
        .insert(
          fotos.map((foto, idx) => ({
            ordem_servico_id: os.id,
            url: foto.url,
            descricao: foto.descricao.trim() || null,
            ordem: idx,
          }))
        );

      if (erroFotos) {
        setSalvando(false);
        setErro(erroFotos.message);
        return;
      }
    }

    localStorage.removeItem(CHAVE_RASCUNHO);
    setTemRascunho(false);
    setSalvoEm(null);
    router.push("/ordens-servico/lista");
  }

  const campo =
    "w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-base text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]";

  const moeda = (v: number) =>
    v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const tituloTela = ehEdicao ? "Editar ordem de serviço" : "Nova ordem de serviço";
  const subtituloTela = ehEdicao
    ? "Os dados salvos estão carregados abaixo. Nada é apagado até você clicar em salvar."
    : "Registre o contratempo que apareceu na obra e o serviço extra que ele gerou.";

  if (carregandoEdicao) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
        <p className="text-base text-[#5A5A5A]">Carregando ordem de serviço...</p>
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
            href={`/ordens-servico/${idEdicao}`}
            className="inline-block bg-[#C2410C] text-white text-base font-medium px-4 py-2.5 rounded-lg hover:bg-[#9A3412] transition"
          >
            Voltar para a OS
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
            href={ehEdicao ? `/ordens-servico/${idEdicao}` : "/dashboard"}
            className="text-base font-medium text-[#5A5A5A] hover:text-[#C2410C]"
          >
            {ehEdicao ? "Voltar para a OS" : "Voltar ao painel"}
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">{tituloTela}</h1>
        <p className="text-base text-[#5A5A5A] mb-3">{subtituloTela}</p>

        <div className="flex flex-wrap items-center gap-3 mb-6 min-h-[26px]">
          {ehEdicao && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A5A32] bg-[#FDF8F2] border border-[#E7D7C6] px-2.5 py-1 rounded-full">
              Modo edição · os dados salvos foram carregados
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
              <h2 className="text-lg font-semibold text-[#1A1A1A]">
                Orçamento e cliente
              </h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              A OS pode vir de um orçamento ou ser criada direto para um cliente.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Orçamento de origem
                </label>
                <select
                  value={orcamentoId}
                  onChange={(e) => {
                    setOrcamentoId(e.target.value);
                    setUsarClienteDoOrcamento(true);
                  }}
                  className={campo}
                >
                  <option value="">Sem vínculo com orçamento</option>
                  {orcamentos.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.titulo} — {o.clientes?.nome || "Sem cliente"} ({moeda(o.valor_total)})
                    </option>
                  ))}
                </select>
                <p className="text-sm text-[#5A5A5A] mt-1">
                  A OS não soma valor ao orçamento. Ela é um documento separado.
                </p>
              </div>

              {usarDoOrcamento && clienteDoOrcamento ? (
                <div className="bg-[#FDFBF8] border border-[#EDE7DF] rounded-lg px-3 py-2.5 space-y-1">
                  <p className="text-sm text-[#5A5A5A]">
                    Cliente desta OS (vem do orçamento)
                  </p>
                  <p className="text-base font-medium text-[#1A1A1A]">
                    {clienteDoOrcamento.nome}
                  </p>
                  <p className="text-sm text-[#5A5A5A]">
                    {[
                      clienteDoOrcamento.telefone,
                      clienteDoOrcamento.documento,
                      clienteDoOrcamento.endereco,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Cadastro sem telefone, CPF ou endereço"}
                  </p>
                  <button
                    type="button"
                    onClick={() => setUsarClienteDoOrcamento(false)}
                    className="text-sm font-medium text-[#C2410C] hover:underline pt-1"
                  >
                    Trocar cliente
                  </button>
                </div>
              ) : (
                <div className="space-y-3 border-t border-[#F2EDE6] pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-base font-semibold text-[#1A1A1A]">
                      Cliente da OS
                    </p>
                    {vinculado && clienteDoOrcamento && (
                      <button
                        type="button"
                        onClick={() => setUsarClienteDoOrcamento(true)}
                        className="text-sm text-[#C2410C] hover:underline"
                      >
                        Usar o cliente do orçamento
                      </button>
                    )}
                  </div>

                  {vinculado && !clienteDoOrcamento && (
                    <p className="text-sm text-[#C2410C] bg-[#FDF0E8] border border-[#F0D9C8] rounded-lg px-3 py-2">
                      Este orçamento foi criado sem cliente. Escolha abaixo quem é o cliente da OS.
                    </p>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setModoCliente("cadastrado")}
                      className={`flex-1 text-base font-medium py-2 rounded-lg border transition ${
                        modoCliente === "cadastrado"
                          ? "bg-[#FDF0E8] border-[#C2410C] text-[#C2410C]"
                          : "bg-white border-[#D9D2C8] text-[#5A5A5A] hover:border-[#C2410C]"
                      }`}
                    >
                      Cliente cadastrado
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoCliente("avulso")}
                      className={`flex-1 text-base font-medium py-2 rounded-lg border transition ${
                        modoCliente === "avulso"
                          ? "bg-[#FDF0E8] border-[#C2410C] text-[#C2410C]"
                          : "bg-white border-[#D9D2C8] text-[#5A5A5A] hover:border-[#C2410C]"
                      }`}
                    >
                      Cliente sem cadastro
                    </button>
                  </div>

                  {modoCliente === "cadastrado" ? (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                          Selecione o cliente *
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
                              {c.telefone ? ` — ${c.telefone}` : ""}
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
                            Os dados vêm do cadastro. Não precisa digitar de novo.
                          </p>
                        )}
                      </div>

                      {clienteEscolhido && (
                        <div className="bg-[#FDFBF8] border border-[#EDE7DF] rounded-lg px-3 py-2.5 space-y-1">
                          <p className="text-sm text-[#5A5A5A]">
                            Dados que vão no PDF
                          </p>
                          <p className="text-base font-medium text-[#1A1A1A]">
                            {clienteEscolhido.nome}
                          </p>
                          <p className="text-sm text-[#5A5A5A]">
                            {[
                              clienteEscolhido.telefone,
                              clienteEscolhido.documento,
                              clienteEscolhido.endereco,
                            ]
                              .filter(Boolean)
                              .join(" · ") ||
                              "Cadastro sem telefone, CPF ou endereço"}
                          </p>
                          {(!clienteEscolhido.telefone ||
                            !clienteEscolhido.endereco) && (
                            <p className="text-sm text-[#C2410C]">
                              Complete o cadastro em{" "}
                              <Link href="/clientes" className="underline font-medium">
                                Clientes
                              </Link>{" "}
                              para o PDF sair completo.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                            Nome do cliente *
                          </label>
                          <input
                            type="text"
                            value={clienteNome}
                            onChange={(e) => setClienteNome(e.target.value)}
                            placeholder="Ex: Marta Ribeiro"
                            className={campo}
                          />
                        </div>
                        <div>
                          <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                            Telefone
                          </label>
                          <input
                            type="text"
                            value={clienteTelefone}
                            onChange={(e) => setClienteTelefone(e.target.value)}
                            placeholder="(11) 99999-9999"
                            className={campo}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                            CPF/CNPJ
                          </label>
                          <input
                            type="text"
                            value={clienteDocumento}
                            onChange={(e) => setClienteDocumento(e.target.value)}
                            className={campo}
                          />
                        </div>
                        <div>
                          <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                            Endereço da obra
                          </label>
                          <input
                            type="text"
                            value={clienteEndereco}
                            onChange={(e) => setClienteEndereco(e.target.value)}
                            placeholder="Rua, número, bairro"
                            className={campo}
                          />
                        </div>
                      </div>
                      <p className="text-sm text-[#5A5A5A]">
                        Para o cliente que nunca foi cadastrado. Se for cliente fixo, use a opção cadastrado.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Título da OS *
                </label>
                <input
                  type="text"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Troca de tubulação não prevista no banheiro"
                  className={campo}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Um nome curto que identifique o aditivo. Aparece no topo do PDF.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">O contratempo</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              O que apareceu na obra e não estava previsto.
            </p>
            <div>
              <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                Descreva o que aconteceu *
              </label>
              <textarea
                value={contratempo}
                onChange={(e) => setContratempo(e.target.value)}
                rows={5}
                placeholder={"Ex: Durante a demolição do revestimento, foi identificada infiltração oculta na parede hidráulica. A tubulação de ferro fundido estava oxidada em três pontos e precisou ser substituída até a coluna do prédio."}
                className={`${campo} resize-none`}
              />
              <p className="text-sm text-[#5A5A5A] mt-1">
                Quanto mais detalhado, mais fácil o cliente entender por que o serviço extra é necessário.
              </p>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">O serviço extra</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              O que precisa ser feito para resolver o contratempo.
            </p>
            <div>
              <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                Descreva o serviço adicional *
              </label>
              <textarea
                value={servicoExtra}
                onChange={(e) => setServicoExtra(e.target.value)}
                rows={5}
                placeholder={"Ex:\n- Quebra e remoção do piso até a coluna\n- Substituição de 6 metros de tubulação\n- Reaterro e recomposição do piso\n- Reparo da impermeabilização"}
                className={`${campo} resize-none`}
              />
              <p className="text-sm text-[#5A5A5A] mt-1">
                Liste item por item o que será executado. Isso vira o corpo do PDF.
              </p>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                4
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Valores</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Quanto custa o serviço extra. O desconto é opcional.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Valor extra (R$) *
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={valorExtra}
                  onChange={(e) => setValorExtra(e.target.value)}
                  placeholder="Ex: 1.850,00"
                  className={campo}
                />
              </div>

              <div>
                <p className="text-base font-medium text-[#1A1A1A] mb-2">Desconto</p>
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
                      placeholder={descontoTipo === "percentual" ? "Ex: 10" : "Ex: 150,00"}
                      className={campo}
                    />
                  </div>
                </div>
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Deixe vazio se não houver desconto.
                </p>
              </div>

              {bruto > 0 && (
                <div className="bg-[#FDFBF8] border border-[#EDE7DF] rounded-lg px-3 py-2 space-y-1 text-base">
                  <div className="flex justify-between text-[#5A5A5A]">
                    <span>Valor do serviço extra</span>
                    <span>{moeda(bruto)}</span>
                  </div>
                  {descontoAplicado > 0 && (
                    <div className="flex justify-between text-[#C2410C]">
                      <span>Desconto</span>
                      <span>- {moeda(descontoAplicado)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-[#1A1A1A] pt-1 border-t border-[#EDE7DF]">
                    <span>Total ao cliente</span>
                    <span>{moeda(valorFinal)}</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                5
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Condições</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Prazo e pagamento do serviço extra.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Prazo extra
                </label>
                <input
                  type="text"
                  value={prazoExtra}
                  onChange={(e) => setPrazoExtra(e.target.value)}
                  placeholder="Ex: 4 dias úteis adicionais"
                  className={campo}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Quanto tempo a mais o serviço extra vai levar.
                </p>
              </div>
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Forma de pagamento do valor extra
                </label>
                <input
                  type="text"
                  value={formaPagamento}
                  onChange={(e) => setFormaPagamento(e.target.value)}
                  placeholder="Ex: 50% na aprovação e 50% na entrega do serviço extra"
                  className={campo}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Como e quando o cliente paga o valor adicional.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                6
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">
                Fotos do contratempo
              </h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Até 4 fotos. A descrição de cada uma sai embaixo da imagem no PDF.
            </p>

            <div className="grid grid-cols-2 gap-3">
              {fotos.map((foto, idx) => (
                <div
                  key={foto.url}
                  className="border border-[#EDE7DF] rounded-lg overflow-hidden"
                >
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
                      onChange={(e) =>
                        atualizarDescricaoFoto(foto.url, e.target.value)
                      }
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
              href={ehEdicao ? `/ordens-servico/${idEdicao}` : "/dashboard"}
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
                : "Salvar ordem de serviço"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default function NovaOs() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
          <p className="text-base text-[#5A5A5A]">Carregando...</p>
        </div>
      }
    >
      <NovaOsConteudo />
    </Suspense>
  );
}
