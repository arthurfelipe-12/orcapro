"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { verificarTrial } from "@/lib/trial";

type Endereco = {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
};

const ENDERECO_VAZIO: Endereco = {
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  estado: "",
};

type Cliente = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  documento: string | null;
  observacoes: string | null;
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
};

function mascaraCep(valor: string) {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

function montarEndereco(e: Endereco) {
  const linha1 = [e.logradouro.trim(), e.numero.trim()].filter(Boolean).join(", ");
  const linha2 = e.complemento.trim();
  const linha3 = [
    e.bairro.trim(),
    [e.cidade.trim(), e.estado.trim()].filter(Boolean).join(" - "),
  ]
    .filter(Boolean)
    .join(", ");
  const linha4 = e.cep.trim() ? `CEP ${e.cep.trim()}` : "";
  return [linha1, linha2, linha3, linha4].filter(Boolean).join(" — ");
}

export default function Clientes() {
  const router = useRouter();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [erro, setErro] = useState("");
  const [avisoCep, setAvisoCep] = useState("");
  const [formAberto, setFormAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [documento, setDocumento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [endereco, setEndereco] = useState<Endereco>(ENDERECO_VAZIO);

  useEffect(() => {
    carregarClientes();
  }, []);

  async function carregarClientes() {
    setCarregando(true);
    try {
      const { data: sessao } = await supabase.auth.getSession();
      if (!sessao.session) {
        router.push("/login");
        return;
      }
      const trial = await verificarTrial();
      if (trial.expirado) {
        router.push("/bloqueado");
        return;
      }
      const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .order("nome", { ascending: true });
      if (error) {
        setErro(error.message);
      } else {
        setClientes(data || []);
      }
    } catch (e) {
      console.error("Erro ao carregar clientes:", e);
      setErro("Não foi possível carregar os dados. Recarregue a página.");
    } finally {
      setCarregando(false);
    }
  }

  function limparFormulario() {
    setNome("");
    setTelefone("");
    setEmail("");
    setDocumento("");
    setObservacoes("");
    setEndereco(ENDERECO_VAZIO);
    setAvisoCep("");
    setEditandoId(null);
  }

  function abrirNovo() {
    limparFormulario();
    setErro("");
    setFormAberto(true);
  }

  function abrirEdicao(cliente: Cliente) {
    setNome(cliente.nome);
    setTelefone(cliente.telefone || "");
    setEmail(cliente.email || "");
    setDocumento(cliente.documento || "");
    setObservacoes(cliente.observacoes || "");
    setEndereco({
      cep: cliente.cep || "",
      logradouro: cliente.logradouro || cliente.endereco || "",
      numero: cliente.numero || "",
      complemento: cliente.complemento || "",
      bairro: cliente.bairro || "",
      cidade: cliente.cidade || "",
      estado: cliente.estado || "",
    });
    setAvisoCep("");
    setEditandoId(cliente.id);
    setErro("");
    setFormAberto(true);
  }

  function atualizarEndereco(campo: keyof Endereco, valor: string) {
    setEndereco((atual) => ({ ...atual, [campo]: valor }));
  }

  async function buscarCep() {
    const digitos = endereco.cep.replace(/\D/g, "");
    if (digitos.length !== 8) {
      setAvisoCep("O CEP precisa ter 8 dígitos.");
      return;
    }
    setBuscandoCep(true);
    setAvisoCep("");
    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`);
      const dados = await resposta.json();
      if (dados.erro) {
        setAvisoCep("CEP não encontrado. Preencha o endereço manualmente.");
        return;
      }
      // Substitui os campos. Nunca soma ao valor anterior.
      setEndereco((atual) => ({
        ...atual,
        cep: mascaraCep(digitos),
        logradouro: dados.logradouro || "",
        bairro: dados.bairro || "",
        cidade: dados.localidade || "",
        estado: dados.uf || "",
      }));
    } catch {
      setAvisoCep("Não foi possível consultar o CEP. Preencha manualmente.");
    } finally {
      setBuscandoCep(false);
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");

    if (!nome.trim()) {
      setErro("O nome do cliente é obrigatório.");
      return;
    }

    setSalvando(true);

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) {
      router.push("/login");
      return;
    }

    const dados = {
      nome: nome.trim(),
      telefone: telefone.trim() || null,
      email: email.trim() || null,
      documento: documento.trim() || null,
      observacoes: observacoes.trim() || null,
      cep: endereco.cep.trim() || null,
      logradouro: endereco.logradouro.trim() || null,
      numero: endereco.numero.trim() || null,
      complemento: endereco.complemento.trim() || null,
      bairro: endereco.bairro.trim() || null,
      cidade: endereco.cidade.trim() || null,
      estado: endereco.estado.trim().toUpperCase() || null,
      endereco: montarEndereco(endereco) || null,
    };

    if (editandoId) {
      const { error } = await supabase
        .from("clientes")
        .update(dados)
        .eq("id", editandoId);
      if (error) {
        setSalvando(false);
        setErro(error.message);
        return;
      }
    } else {
      const { error } = await supabase
        .from("clientes")
        .insert({ ...dados, user_id: userId });
      if (error) {
        setSalvando(false);
        setErro(error.message);
        return;
      }
    }

    setSalvando(false);
    setFormAberto(false);
    limparFormulario();
    carregarClientes();
  }

  async function excluir(id: string) {
    if (!confirm("Excluir este cliente? Os orçamentos dele ficarão sem cliente vinculado.")) {
      return;
    }
    const { error } = await supabase.from("clientes").delete().eq("id", id);
    if (error) {
      setErro(error.message);
      return;
    }
    carregarClientes();
  }

  const filtrados = clientes.filter(
    (c) =>
      c.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (c.telefone || "").includes(busca) ||
      (c.cidade || "").toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FDFBF8]">
      <header className="bg-white border-b border-[#EDE7DF]">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#C2410C] flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="text-lg font-bold text-[#1A1A1A]">OrçaPro</span>
          </Link>
          <Link href="/dashboard" className="text-sm text-[#5A5A5A] hover:text-[#C2410C]">
            Voltar ao painel
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[#1A1A1A]">Clientes</h1>
            <p className="text-sm text-[#5A5A5A] mt-1">
              {clientes.length} {clientes.length === 1 ? "cliente cadastrado" : "clientes cadastrados"}
            </p>
          </div>
          <button
            onClick={abrirNovo}
            className="bg-[#C2410C] text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-[#9A3412] transition"
          >
            Novo cliente
          </button>
        </div>

        {erro && !formAberto && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5 mb-4">
            {erro}
          </p>
        )}

        <input
          type="text"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, telefone ou cidade"
          className="w-full border border-[#D9D2C8] rounded-lg px-4 py-2.5 text-sm text-[#1A1A1A] bg-white focus:outline-none focus:border-[#C2410C] mb-4"
        />

        {carregando ? (
          <p className="text-sm text-[#5A5A5A]">Carregando...</p>
        ) : filtrados.length === 0 ? (
          <div className="bg-white border border-[#EDE7DF] rounded-2xl p-10 text-center">
            <p className="text-[#5A5A5A] text-sm">
              {clientes.length === 0
                ? "Nenhum cliente cadastrado ainda. Comece adicionando o primeiro."
                : "Nenhum cliente encontrado para essa busca."}
            </p>
          </div>
        ) : (
          <div className="bg-white border border-[#EDE7DF] rounded-2xl overflow-hidden">
            {filtrados.map((cliente, i) => (
              <div
                key={cliente.id}
                className={`px-5 py-4 flex items-center justify-between gap-4 ${
                  i > 0 ? "border-t border-[#F2EDE6]" : ""
                }`}
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#1A1A1A] truncate">{cliente.nome}</p>
                  <p className="text-sm text-[#5A5A5A] truncate">
                    {[cliente.telefone, cliente.email].filter(Boolean).join(" · ") || "Sem contato"}
                  </p>
                  {cliente.endereco && (
                    <p className="text-xs text-[#8A8A8A] truncate mt-0.5">{cliente.endereco}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => abrirEdicao(cliente)}
                    className="text-sm text-[#5A5A5A] hover:text-[#C2410C] px-2 py-1"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => excluir(cliente.id)}
                    className="text-sm text-[#5A5A5A] hover:text-red-600 px-2 py-1"
                  >
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {formAberto && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 my-auto">
            <h2 className="text-lg font-bold text-[#1A1A1A]">
              {editandoId ? "Editar cliente" : "Novo cliente"}
            </h2>

            <form onSubmit={salvar} className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Nome *</label>
                <input
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                  className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Telefone</label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A1A1A] mb-1">CPF/CNPJ</label>
                  <input
                    type="text"
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">E-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                />
              </div>

              {/* ENDEREÇO */}
              <div className="border-t border-[#F2EDE6] pt-3">
                <p className="text-sm font-semibold text-[#1A1A1A] mb-2">Endereço</p>

                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">CEP</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={endereco.cep}
                    onChange={(e) => atualizarEndereco("cep", mascaraCep(e.target.value))}
                    placeholder="00000-000"
                    maxLength={9}
                    className="w-36 border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                  />
                  <button
                    type="button"
                    onClick={buscarCep}
                    disabled={buscandoCep}
                    className="px-4 py-2 text-sm rounded-lg border border-[#1A1A1A] font-medium hover:bg-[#1A1A1A] hover:text-white transition disabled:opacity-50"
                  >
                    {buscandoCep ? "Buscando..." : "Buscar CEP"}
                  </button>
                </div>
                {avisoCep && <p className="text-xs text-[#B71C1C] mt-1.5">{avisoCep}</p>}

                <div className="grid grid-cols-3 gap-3 mt-3">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Rua</label>
                    <input
                      type="text"
                      value={endereco.logradouro}
                      onChange={(e) => atualizarEndereco("logradouro", e.target.value)}
                      className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Número</label>
                    <input
                      type="text"
                      value={endereco.numero}
                      onChange={(e) => atualizarEndereco("numero", e.target.value)}
                      className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div>
                    <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Complemento</label>
                    <input
                      type="text"
                      value={endereco.complemento}
                      onChange={(e) => atualizarEndereco("complemento", e.target.value)}
                      placeholder="Apto, bloco"
                      className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Bairro</label>
                    <input
                      type="text"
                      value={endereco.bairro}
                      onChange={(e) => atualizarEndereco("bairro", e.target.value)}
                      className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mt-3">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Cidade</label>
                    <input
                      type="text"
                      value={endereco.cidade}
                      onChange={(e) => atualizarEndereco("cidade", e.target.value)}
                      className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1A1A1A] mb-1">UF</label>
                    <input
                      type="text"
                      value={endereco.estado}
                      onChange={(e) =>
                        atualizarEndereco("estado", e.target.value.toUpperCase().slice(0, 2))
                      }
                      maxLength={2}
                      placeholder="SP"
                      className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] uppercase focus:outline-none focus:border-[#C2410C]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1A1A1A] mb-1">Observações</label>
                <textarea
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  rows={2}
                  className="w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C2410C] resize-none"
                />
              </div>

              {erro && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  {erro}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormAberto(false);
                    limparFormulario();
                    setErro("");
                  }}
                  className="flex-1 border border-[#D9D2C8] text-[#5A5A5A] font-medium py-2.5 rounded-lg hover:bg-[#FDFBF8] transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="flex-1 bg-[#C2410C] text-white font-medium py-2.5 rounded-lg hover:bg-[#9A3412] transition disabled:opacity-60"
                >
                  {salvando ? "Salvando..." : "Salvar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
