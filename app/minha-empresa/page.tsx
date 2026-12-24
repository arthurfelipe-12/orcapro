"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function MinhaEmpresa() {
  const router = useRouter();
  const inputArquivo = useRef<HTMLInputElement>(null);
  const inputAssinatura = useRef<HTMLInputElement>(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [enviandoAssinatura, setEnviandoAssinatura] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [nomeEmpresa, setNomeEmpresa] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [telefone, setTelefone] = useState("");
  const [documento, setDocumento] = useState("");
  const [emailEmpresa, setEmailEmpresa] = useState("");
  const [endereco, setEndereco] = useState("");
  const [site, setSite] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [assinaturaUrl, setAssinaturaUrl] = useState("");

  useEffect(() => {
    carregar();
  }, []);

  async function carregar() {
    const { data: sessao } = await supabase.auth.getSession();

    if (!sessao.session) {
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("configuracoes")
      .select("*")
      .eq("user_id", sessao.session.user.id)
      .maybeSingle();

    if (error) {
      setErro(error.message);
    } else if (data) {
      setNomeEmpresa(data.nome_empresa || "");
      setSubtitulo(data.subtitulo || "");
      setTelefone(data.telefone || "");
      setDocumento(data.documento || "");
      setEmailEmpresa(data.email_empresa || "");
      setEndereco(data.endereco || "");
      setSite(data.site || "");
      setLogoUrl(data.logo_url || "");
      setAssinaturaUrl(data.assinatura_url || "");
    }

    setCarregando(false);
  }

  async function gravar(campos: Record<string, unknown>) {
    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;

    if (!userId) {
      router.push("/login");
      return false;
    }

    const { error } = await supabase.from("configuracoes").upsert(
      {
        user_id: userId,
        nome_empresa: nomeEmpresa.trim() || null,
        subtitulo: subtitulo.trim() || null,
        telefone: telefone.trim() || null,
        documento: documento.trim() || null,
        email_empresa: emailEmpresa.trim() || null,
        endereco: endereco.trim() || null,
        site: site.trim() || null,
        logo_url: logoUrl || null,
        assinatura_url: assinaturaUrl || null,
        ...campos,
      } as never,
      { onConflict: "user_id" }
    );

    if (error) {
      setErro(error.message);
      return false;
    }

    return true;
  }

  async function enviarLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;

    setErro("");
    setSucesso("");

    if (!arquivo.type.startsWith("image/")) {
      setErro("O arquivo precisa ser uma imagem.");
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      setErro("A imagem precisa ter no máximo 2 MB.");
      return;
    }

    setEnviandoLogo(true);

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;

    if (!userId) {
      router.push("/login");
      return;
    }

    const extensao = arquivo.name.split(".").pop() || "png";
    const caminho = `${userId}/logo.${extensao}`;

    const { error: erroUpload } = await supabase.storage
      .from("logos")
      .upload(caminho, arquivo, { upsert: true });

    if (erroUpload) {
      setEnviandoLogo(false);
      setErro(erroUpload.message);
      return;
    }

    const { data: publica } = supabase.storage.from("logos").getPublicUrl(caminho);
    const url = `${publica.publicUrl}?v=${Date.now()}`;
    const ok = await gravar({ logo_url: url });

    setEnviandoLogo(false);

    if (!ok) return;

    setLogoUrl(url);
    setSucesso("Logo enviada.");
  }

  async function removerLogo() {
    setErro("");
    setSucesso("");

    const ok = await gravar({ logo_url: null });
    if (!ok) return;

    setLogoUrl("");
    setSucesso("Logo removida.");
  }

  async function enviarAssinatura(e: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;

    setErro("");
    setSucesso("");

    if (!arquivo.type.startsWith("image/")) {
      setErro("O arquivo precisa ser uma imagem.");
      return;
    }

    if (arquivo.size > 2 * 1024 * 1024) {
      setErro("A imagem precisa ter no máximo 2 MB.");
      return;
    }

    setEnviandoAssinatura(true);

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;

    if (!userId) {
      router.push("/login");
      return;
    }

    const extensao = arquivo.name.split(".").pop() || "png";
    const caminho = `${userId}/assinatura.${extensao}`;

    const { error: erroUpload } = await supabase.storage
      .from("logos")
      .upload(caminho, arquivo, { upsert: true });

    if (erroUpload) {
      setEnviandoAssinatura(false);
      setErro(erroUpload.message);
      return;
    }

    const { data: publica } = supabase.storage.from("logos").getPublicUrl(caminho);
    const url = `${publica.publicUrl}?v=${Date.now()}`;
    const ok = await gravar({ assinatura_url: url });

    setEnviandoAssinatura(false);

    if (!ok) return;

    setAssinaturaUrl(url);
    setSucesso("Assinatura enviada.");
  }

  async function removerAssinatura() {
    setErro("");
    setSucesso("");

    const ok = await gravar({ assinatura_url: null });
    if (!ok) return;

    setAssinaturaUrl("");
    setSucesso("Assinatura removida.");
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setSucesso("");

    if (!nomeEmpresa.trim()) {
      setErro("Preencha o nome da empresa.");
      return;
    }

    setSalvando(true);
    const ok = await gravar({});
    setSalvando(false);

    if (!ok) return;

    setSucesso("Informações salvas. Já valem para os próximos PDFs.");
  }

  const campo =
    "w-full border border-[#D9D2C8] rounded-lg px-3 py-2 text-base text-[#1A1A1A] focus:outline-none focus:border-[#C2410C]";

  if (carregando) {
    return (
      <div className="min-h-screen bg-[#FDFBF8] flex items-center justify-center">
        <p className="text-base text-[#5A5A5A]">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FDFBF8]">
      <header className="bg-white border-b border-[#EDE7DF]">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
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

      <main className="max-w-3xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-[#1A1A1A] mb-1">Minha empresa</h1>
        <p className="text-base text-[#5A5A5A] mb-6">
          Estes dados aparecem no cabeçalho de todos os orçamentos e ordens de serviço.
        </p>

        <form onSubmit={salvar} className="space-y-5">
          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">
                Informações da empresa
              </h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              Só o que estiver preenchido aqui aparece no PDF.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Nome da empresa *
                </label>
                <input
                  type="text"
                  value={nomeEmpresa}
                  onChange={(e) => setNomeEmpresa(e.target.value)}
                  placeholder="Ex: Reformas Silva"
                  className={campo}
                />
              </div>

              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Frase da empresa
                </label>
                <input
                  type="text"
                  value={subtitulo}
                  onChange={(e) => setSubtitulo(e.target.value)}
                  placeholder="Ex: Manutenções e instalações elétricas"
                  className={campo}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Aparece logo abaixo do nome da empresa, no cabeçalho do PDF.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className={campo}
                  />
                </div>
                <div>
                  <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                    CPF ou CNPJ
                  </label>
                  <input
                    type="text"
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="00.000.000/0000-00"
                    className={campo}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                    E-mail
                  </label>
                  <input
                    type="text"
                    value={emailEmpresa}
                    onChange={(e) => setEmailEmpresa(e.target.value)}
                    placeholder="contato@suaempresa.com.br"
                    className={campo}
                  />
                </div>
                <div>
                  <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                    Site
                  </label>
                  <input
                    type="text"
                    value={site}
                    onChange={(e) => setSite(e.target.value)}
                    placeholder="www.suaempresa.com.br"
                    className={campo}
                  />
                </div>
              </div>

              <div>
                <label className="block text-base font-medium text-[#1A1A1A] mb-1">
                  Endereço
                </label>
                <input
                  type="text"
                  value={endereco}
                  onChange={(e) => setEndereco(e.target.value)}
                  placeholder="Rua, número, bairro, cidade"
                  className={campo}
                />
                <p className="text-sm text-[#5A5A5A] mt-1">
                  Aparece embaixo do nome da empresa, no cabeçalho do PDF.
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white border border-[#EDE7DF] rounded-2xl p-5">
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-7 h-7 rounded-full bg-[#C2410C] text-white text-sm font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <h2 className="text-lg font-semibold text-[#1A1A1A]">Logo e assinatura</h2>
            </div>
            <p className="text-sm text-[#5A5A5A] mb-4 ml-9">
              A logo vai no topo do PDF. A assinatura vai no rodapé.
            </p>

            <div className="space-y-5">
              <div>
                <p className="text-base font-medium text-[#1A1A1A] mb-2">
                  Logo da empresa
                </p>
                {logoUrl ? (
                  <div className="border border-[#EDE7DF] rounded-lg p-6 bg-[#FDFBF8] flex flex-col items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoUrl}
                      alt="Logo da empresa"
                      className="max-h-28 max-w-full object-contain"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => inputArquivo.current?.click()}
                        className="text-sm font-medium text-[#C2410C] hover:underline"
                      >
                        Trocar logo
                      </button>
                      <span className="text-[#D9D2C8]">|</span>
                      <button
                        type="button"
                        onClick={removerLogo}
                        className="text-sm font-medium text-[#5A5A5A] hover:text-red-600"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => inputArquivo.current?.click()}
                    disabled={enviandoLogo}
                    className="w-full border-2 border-dashed border-[#D9D2C8] rounded-lg py-8 text-center hover:border-[#C2410C] transition disabled:opacity-60"
                  >
                    <p className="text-base font-medium text-[#1A1A1A]">
                      {enviandoLogo ? "Enviando..." : "Clique para escolher a imagem"}
                    </p>
                    <p className="text-sm text-[#5A5A5A] mt-1">
                      PNG, JPG ou WEBP · até 2 MB
                    </p>
                  </button>
                )}
                <input
                  ref={inputArquivo}
                  type="file"
                  accept="image/*"
                  onChange={enviarLogo}
                  className="hidden"
                />
              </div>

              <div>
                <p className="text-base font-medium text-[#1A1A1A] mb-2">
                  Assinatura digitalizada
                </p>
                {assinaturaUrl ? (
                  <div className="border border-[#EDE7DF] rounded-lg p-6 bg-[#FDFBF8] flex flex-col items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={assinaturaUrl}
                      alt="Assinatura"
                      className="max-h-24 max-w-full object-contain"
                    />
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => inputAssinatura.current?.click()}
                        className="text-sm font-medium text-[#C2410C] hover:underline"
                      >
                        Trocar assinatura
                      </button>
                      <span className="text-[#D9D2C8]">|</span>
                      <button
                        type="button"
                        onClick={removerAssinatura}
                        className="text-sm font-medium text-[#5A5A5A] hover:text-red-600"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => inputAssinatura.current?.click()}
                    disabled={enviandoAssinatura}
                    className="w-full border-2 border-dashed border-[#D9D2C8] rounded-lg py-8 text-center hover:border-[#C2410C] transition disabled:opacity-60"
                  >
                    <p className="text-base font-medium text-[#1A1A1A]">
                      {enviandoAssinatura ? "Enviando..." : "Clique para enviar a assinatura"}
                    </p>
                    <p className="text-sm text-[#5A5A5A] mt-1">
                      Foto ou imagem da assinatura em fundo branco · até 2 MB
                    </p>
                  </button>
                )}
                <input
                  ref={inputAssinatura}
                  type="file"
                  accept="image/*"
                  onChange={enviarAssinatura}
                  className="hidden"
                />
                <p className="text-sm text-[#5A5A5A] mt-2">
                  A assinatura aparece no rodapé de todo PDF gerado.
                </p>
              </div>
            </div>
          </section>

          {erro && (
            <p className="text-base text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-2.5">
              {erro}
            </p>
          )}

          {sucesso && (
            <p className="text-base text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2.5">
              {sucesso}
            </p>
          )}

          <div className="flex gap-3">
            <Link
              href="/dashboard"
              className="flex-1 text-center border border-[#D9D2C8] text-[#5A5A5A] text-base font-medium py-3 rounded-lg hover:bg-white transition"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={salvando}
              className="flex-1 bg-[#C2410C] text-white text-base font-medium py-3 rounded-lg hover:bg-[#9A3412] transition disabled:opacity-60"
            >
              {salvando ? "Salvando..." : "Salvar informações"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
