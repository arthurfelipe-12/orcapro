"use client";

import { useEffect, useRef, useState } from "react";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { supabase } from "@/lib/supabase";

type Item = {
  descricao: string;
  quantidade: number;
  unidade: string;
  valor_unitario: number;
  valor_total: number;
  material_incluso?: boolean | null;
};

type ClientePdf = {
  nome: string;
  telefone?: string | null;
  documento?: string | null;
  email?: string | null;
  endereco?: string | null;
};

type EmpresaInfo = {
  telefone?: string | null;
  documento?: string | null;
  email?: string | null;
  endereco?: string | null;
  site?: string | null;
};

type Foto = { url: string; descricao?: string | null };

type Dados = {
  docId?: string | null;
  numero?: number | null;
  ano?: number | null;
  titulo: string;
  tipo?: string | null;
  cliente: string | ClientePdf;
  data: string;
  escopo: string | null;
  valor_total: number;
  validade_dias: number | null;
  prazo_execucao: string | null;
  forma_pagamento: string | null;
  garantia: string | null;
  empresa: string;
  empresaInfo?: EmpresaInfo | null;
  logoUrl: string | null;
  assinaturaUrl?: string | null;
  itens: Item[];
  desconto_tipo?: "valor" | "percentual" | null;
  desconto_valor?: number | null;
  fotos?: Foto[];
};

const LARGURA_MM = 210;
const ALTURA_MM = 297;

function desenharPaginas(pdf: jsPDF, img: string, alturaOriginalMm: number) {
  let alturaMm = alturaOriginalMm;

  const paginas = Math.ceil(alturaMm / ALTURA_MM);
  if (paginas > 1) {
    const alvo = (paginas - 1) * ALTURA_MM;
    if (alturaMm <= alvo * 1.08) alturaMm = alvo;
  }

  if (alturaMm <= ALTURA_MM) {
    pdf.addImage(img, "JPEG", 0, 0, LARGURA_MM, alturaMm);
    return;
  }

  let deslocamento = 0;
  let restante = alturaMm;
  let primeira = true;

  while (restante > 0) {
    if (!primeira) pdf.addPage();
    pdf.addImage(img, "JPEG", 0, -deslocamento, LARGURA_MM, alturaMm);
    deslocamento += ALTURA_MM;
    restante -= ALTURA_MM;
    primeira = false;
  }
}

function salvarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export default function BotaoPdf({ dados }: { dados: Dados }) {
  const [gerando, setGerando] = useState(false);
  const [acao, setAcao] = useState<"baixar" | "whats" | "share" | null>(null);
  const [aviso, setAviso] = useState("");
  const cache = useRef<{ chave: string; blob: Blob } | null>(null);

  const chave = JSON.stringify(dados);

  const moeda = (v: number) =>
    Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const cli: ClientePdf =
    typeof dados.cliente === "string" ? { nome: dados.cliente } : dados.cliente;

  const ehPre = dados.tipo === "pre";
  const ehOs = dados.tipo === "os";

  const rotuloDocumento = ehOs
    ? "Ordem de serviço"
    : ehPre
    ? "Pré-orçamento"
    : "Orçamento de serviço";

  const prefixoArquivo = ehOs
    ? "ordem-servico"
    : ehPre
    ? "pre-orcamento"
    : "orcamento";

  function limparNome(texto: string): string {
    return texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  // Código do link: curto e legível.
  // OS usa numero/ano. Orçamento e pré usam 6 caracteres do id do documento.
  const codigoLink = (() => {
    const prefixo = ehOs ? "os" : ehPre ? "pre" : "orc";
    const anoAtual = String(dados.ano || new Date().getFullYear());

    if (ehOs && dados.numero) {
      return `os-${String(dados.numero).padStart(3, "0")}-${anoAtual}`;
    }

    const base = (dados.docId || "").replace(/-/g, "").slice(0, 6);
    return `${prefixo}-${base || "temp"}`;
  })();

  const info = dados.empresaInfo || {};

  const linhaContato = [
    info.telefone,
    info.documento ? `CNPJ/CPF ${info.documento}` : null,
    info.email,
    info.site,
  ]
    .filter(Boolean)
    .join(" · ");

  const selo = `
    <div style="display:flex;justify-content:flex-end;margin-bottom:14px;">
      <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border:1px solid #E7D7C6;border-radius:999px;background:#FDF8F2;">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;border-radius:999px;background:#C2410C;color:#FFFFFF;font-size:7px;font-weight:bold;line-height:1;">✓</span>
        <span style="font-size:8px;font-weight:bold;letter-spacing:0.08em;color:#8A5A32;text-transform:uppercase;">OrçaPro Digital</span>
      </div>
    </div>`;

  const blocoEmpresa = `
    <div style="display:flex;align-items:flex-start;gap:14px;max-width:66%;">
      ${
        dados.logoUrl
          ? `<img src="${dados.logoUrl}" style="max-height:64px;max-width:150px;object-fit:contain;" />`
          : ""
      }
      <div>
        <p style="margin:0;font-size:18px;font-weight:bold;">${dados.empresa}</p>
        <p style="margin:3px 0 0;font-size:10px;font-weight:bold;text-transform:uppercase;letter-spacing:0.08em;color:#C2410C;">${rotuloDocumento}</p>
        ${
          dados.titulo
            ? `<p style="margin:4px 0 0;font-size:12.5px;font-weight:bold;color:#1A1A1A;line-height:1.35;">${dados.titulo}</p>`
            : ""
        }
        ${
          info.endereco
            ? `<p style="margin:4px 0 0;font-size:10.5px;color:#777;line-height:1.5;">${info.endereco}</p>`
            : ""
        }
        ${
          linhaContato
            ? `<p style="margin:2px 0 0;font-size:10.5px;color:#777;line-height:1.5;">${linhaContato}</p>`
            : ""
        }
      </div>
    </div>`;

  const divisorDocumento = `
    <table style="width:100%;border-collapse:collapse;margin-bottom:28px;">
      <tr>
        <td style="width:50%;padding:0;vertical-align:middle;">
          <div style="border-top:2px solid #C2410C;height:0;line-height:0;font-size:0;">&nbsp;</div>
        </td>
        <td style="width:1%;padding:0 14px;white-space:nowrap;text-align:center;vertical-align:middle;">
          <span style="font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:0.14em;color:#C2410C;">${rotuloDocumento}</span>
        </td>
        <td style="width:50%;padding:0;vertical-align:middle;">
          <div style="border-top:2px solid #C2410C;height:0;line-height:0;font-size:0;">&nbsp;</div>
        </td>
      </tr>
    </table>`;

  const subtotal = dados.itens.reduce(
    (soma, i) => soma + Number(i.valor_total || 0),
    0
  );

  const desconto = (() => {
    const bruto = Number(dados.desconto_valor || 0);
    if (!bruto || bruto <= 0) return 0;
    if (dados.desconto_tipo === "percentual") {
      return Math.min((subtotal * bruto) / 100, subtotal);
    }
    return Math.min(bruto, subtotal);
  })();

  const totalFinal = subtotal - desconto;

  const nomeArquivo = () =>
    `${prefixoArquivo}-${limparNome(dados.titulo) || codigoLink}-${limparNome(
      cli.nome
    )}.pdf`;

  function numeroWhats(): string {
    const digitos = (cli.telefone || "").replace(/\D/g, "");
    if (!digitos) return "";
    if (digitos.length >= 12) return digitos;
    if (digitos.length >= 10) return `55${digitos}`;
    return "";
  }

  function textoWhats(link: string): string {
    const linhas = [
      `Olá, ${cli.nome}!`,
      "",
      `Segue ${ehOs ? "a" : "o"} ${rotuloDocumento.toLowerCase()} referente a "${dados.titulo}".`,
      `Valor total: ${moeda(totalFinal)}.`,
    ];

    if (dados.validade_dias && !ehOs) {
      linhas.push(`Validade: ${dados.validade_dias} dias.`);
    }

    linhas.push(
      "",
      `Abrir: ${link}`,
      "",
      "Qualquer dúvida estou à disposição.",
      dados.empresa
    );

    return linhas.join("\n");
  }

  async function capturar(html: string) {
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.left = "-9999px";
    container.style.top = "0";
    container.style.width = "794px";
    container.style.background = "#FFFFFF";
    container.style.padding = "48px";
    container.style.fontFamily = "Arial, Helvetica, sans-serif";
    container.style.color = "#1A1A1A";
    container.innerHTML = html;
    document.body.appendChild(container);

    try {
      await Promise.all(
        Array.from(container.querySelectorAll("img")).map(
          (img) =>
            new Promise((resolve) => {
              if (img.complete) return resolve(true);
              img.onload = () => resolve(true);
              img.onerror = () => resolve(true);
            })
        )
      );

      const canvas = await html2canvas(container, {
        scale: 2,
        backgroundColor: "#FFFFFF",
        useCORS: true,
      });

      return canvas.toDataURL("image/jpeg", 0.95);
    } finally {
      document.body.removeChild(container);
    }
  }

  function alturaDaImagem(dataUrl: string): Promise<number> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        resolve((img.height * LARGURA_MM) / img.width);
      };
      img.onerror = () => resolve(ALTURA_MM);
      img.src = dataUrl;
    });
  }

  async function construirBlob(): Promise<Blob> {
    const linhasItens = dados.itens
      .map((i) => {
        const material =
          i.material_incluso === true
            ? `<span style="display:inline-block;padding:2px 7px;border-radius:4px;background:#F0FDF4;color:#15803D;font-size:10px;font-weight:bold;">Material incluso</span>`
            : i.material_incluso === false
            ? `<span style="display:inline-block;padding:2px 7px;border-radius:4px;background:#F5F5F5;color:#666;font-size:10px;font-weight:bold;">Só mão de obra</span>`
            : "";

        return `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #E5E5E5;font-size:12px;">
            ${i.descricao}
            ${material ? `<div style="margin-top:4px;">${material}</div>` : ""}
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #E5E5E5;font-size:12px;text-align:center;">${Number(
            i.quantidade
          )} ${i.unidade}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #E5E5E5;font-size:12px;text-align:right;">${moeda(
            i.valor_unitario
          )}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #E5E5E5;font-size:12px;text-align:right;font-weight:bold;">${moeda(
            i.valor_total
          )}</td>
        </tr>`;
      })
      .join("");

    const linhasCliente = [
      cli.telefone ? { rotulo: "Telefone", valor: cli.telefone } : null,
      cli.documento ? { rotulo: "CPF/CNPJ", valor: cli.documento } : null,
      cli.email ? { rotulo: "E-mail", valor: cli.email } : null,
      cli.endereco ? { rotulo: "Endereço da obra", valor: cli.endereco } : null,
    ].filter((l): l is { rotulo: string; valor: string } => l !== null);

    const blocoCliente = `
      <div style="background:#FDFBF8;border:1px solid #EDE7DF;border-radius:8px;padding:14px 18px;margin-bottom:24px;">
        <p style="margin:0 0 4px;font-size:10px;font-weight:bold;text-transform:uppercase;letter-spacing:0.08em;color:#C2410C;">Cliente</p>
        <p style="margin:0;font-size:14px;font-weight:bold;">${cli.nome}</p>
        ${linhasCliente
          .map(
            (l) =>
              `<p style="margin:4px 0 0;font-size:11px;color:#333;"><span style="color:#777;">${l.rotulo}:</span> ${l.valor}</p>`
          )
          .join("")}
      </div>`;

    const condicoes = [
      dados.validade_dias && !ehOs
        ? `<p style="margin:0 0 6px;font-size:12px;"><strong>Validade da proposta:</strong> ${dados.validade_dias} dias</p>`
        : "",
      dados.prazo_execucao
        ? `<p style="margin:0 0 6px;font-size:12px;"><strong>Prazo de execução:</strong> ${dados.prazo_execucao}</p>`
        : "",
      dados.forma_pagamento
        ? `<p style="margin:0 0 6px;font-size:12px;"><strong>Forma de pagamento:</strong> ${dados.forma_pagamento}</p>`
        : "",
      dados.garantia
        ? `<p style="margin:0 0 6px;font-size:12px;"><strong>Garantia:</strong> ${dados.garantia}</p>`
        : "",
    ].join("");

    const blocoTotais =
      desconto > 0
        ? `
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#555;margin-bottom:6px;">
            <span>Subtotal</span>
            <span>${moeda(subtotal)}</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:12px;color:#C2410C;margin-bottom:8px;">
            <span>Desconto${dados.desconto_tipo === "percentual" ? ` (${Number(dados.desconto_valor)}%)` : ""}</span>
            <span>- ${moeda(desconto)}</span>
          </div>
          <div style="border-top:1px solid #EDE7DF;padding-top:8px;display:flex;justify-content:space-between;font-size:15px;font-weight:bold;">
            <span>Total</span>
            <span>${moeda(totalFinal)}</span>
          </div>`
        : `
          <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:bold;">
            <span>Total</span>
            <span>${moeda(totalFinal)}</span>
          </div>`;

    const htmlDocumento = `
      <div style="position:relative;">
        ${selo}
        <div style="position:relative;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:20px;">
            ${blocoEmpresa}
            <div style="text-align:right;flex-shrink:0;">
              <p style="margin:0;font-size:11px;color:#777;">Data</p>
              <p style="margin:2px 0 0;font-size:13px;font-weight:bold;">${dados.data}</p>
            </div>
          </div>
          ${divisorDocumento}
          <h1 style="margin:0 0 16px;font-size:20px;font-weight:bold;">${dados.titulo}</h1>
          ${blocoCliente}
          ${
            dados.escopo
              ? `<div style="margin-bottom:24px;">
                  <p style="margin:0 0 6px;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.06em;color:#C2410C;">Escopo do serviço</p>
                  <p style="margin:0;font-size:12px;line-height:1.6;color:#333;white-space:pre-wrap;">${dados.escopo}</p>
                </div>`
              : ""
          }
          <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
            <thead>
              <tr style="background:#FDFBF8;">
                <th style="padding:10px 8px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#777;border-bottom:1px solid #E5E5E5;">Descrição</th>
                <th style="padding:10px 8px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#777;border-bottom:1px solid #E5E5E5;">Qtd</th>
                <th style="padding:10px 8px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#777;border-bottom:1px solid #E5E5E5;">Valor un.</th>
                <th style="padding:10px 8px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#777;border-bottom:1px solid #E5E5E5;">Total</th>
              </tr>
            </thead>
            <tbody>${linhasItens}</tbody>
          </table>
          <div style="display:flex;justify-content:flex-end;margin-bottom:28px;">
            <div style="min-width:260px;background:#FDFBF8;border:1px solid #EDE7DF;border-radius:8px;padding:14px 18px;">
              ${blocoTotais}
            </div>
          </div>
          ${
            condicoes
              ? `<div style="margin-bottom:28px;">
                  <p style="margin:0 0 8px;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.06em;color:#C2410C;">Condições</p>
                  ${condicoes}
                </div>`
              : ""
          }
          <div style="border-top:1px solid #E5E5E5;padding-top:16px;margin-top:32px;">
            <div style="display:flex;gap:40px;">
              <div style="flex:1;text-align:center;">
                ${
                  dados.assinaturaUrl
                    ? `<img src="${dados.assinaturaUrl}" style="max-height:52px;max-width:180px;object-fit:contain;margin:0 auto 4px;display:block;" />`
                    : `<div style="height:52px;"></div>`
                }
                <div style="border-top:1px solid #999;padding-top:6px;">
                  <p style="margin:0;font-size:10px;color:#777;">${dados.empresa}</p>
                </div>
              </div>
              <div style="flex:1;text-align:center;">
                <div style="height:52px;"></div>
                <div style="border-top:1px solid #999;padding-top:6px;">
                  <p style="margin:0;font-size:10px;color:#777;">${cli.nome}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const imgDocumento = await capturar(htmlDocumento);
    const pdf = new jsPDF("p", "mm", "a4");

    desenharPaginas(pdf, imgDocumento, await alturaDaImagem(imgDocumento));

    if (dados.fotos && dados.fotos.length > 0) {
      const htmlFotos = `
        <div style="position:relative;">
          ${selo}
          <div style="position:relative;">
            <div style="border-bottom:2px solid #C2410C;padding-bottom:14px;margin-bottom:24px;">
              <p style="margin:0;font-size:11px;color:#777;">${dados.empresa}</p>
              <p style="margin:2px 0 0;font-size:18px;font-weight:bold;">Registro fotográfico</p>
              <p style="margin:4px 0 0;font-size:11px;color:#777;">${dados.titulo} · ${cli.nome} · ${dados.data}</p>
              ${
                linhaContato
                  ? `<p style="margin:2px 0 0;font-size:10px;color:#999;">${linhaContato}</p>`
                  : ""
              }
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:16px;">
              ${dados.fotos
                .slice(0, 4)
                .map((foto, idx) => {
                  const legenda =
                    foto.descricao && foto.descricao.trim()
                      ? foto.descricao.trim()
                      : `Foto ${idx + 1}`;

                  return `<div style="width:calc(50% - 8px);">
                      <div style="width:100%;height:300px;overflow:hidden;border:1px solid #E5E5E5;border-radius:6px;">
                        <img src="${foto.url}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                      </div>
                      <p style="margin:6px 0 0;font-size:10px;color:#555;text-align:center;line-height:1.4;">${legenda}</p>
                    </div>`;
                })
                .join("")}
            </div>
          </div>
        </div>
      `;

      const imgFotos = await capturar(htmlFotos);
      pdf.addPage();
      desenharPaginas(pdf, imgFotos, await alturaDaImagem(imgFotos));
    }

    return pdf.output("blob");
  }

  async function obterBlob(): Promise<Blob> {
    if (cache.current && cache.current.chave === chave) {
      return cache.current.blob;
    }
    const blob = await construirBlob();
    cache.current = { chave, blob };
    return blob;
  }

  // Pré-gera o PDF quando a tela abre.
  // É o que faz o compartilhamento nativo funcionar no iPhone:
  // no clique, o arquivo já existe e o navegador não perde a autorização.
  useEffect(() => {
    const timer = setTimeout(() => {
      obterBlob().catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  async function publicar(): Promise<string> {
    const blob = await obterBlob();

    const { data: sessao } = await supabase.auth.getSession();
    const userId = sessao.session?.user.id;
    if (!userId) throw new Error("Sessão expirada. Entre novamente.");

    const caminho = `${userId}/propostas/${codigoLink}.pdf`;

    const { error: erroUpload } = await supabase.storage
      .from("logos")
      .upload(caminho, blob, { contentType: "application/pdf", upsert: true });

    if (erroUpload) throw new Error(erroUpload.message);

    const { data: publica } = supabase.storage.from("logos").getPublicUrl(caminho);

    const { error: erroLink } = await supabase
      .from("links_publicos")
      .upsert(
        { codigo: codigoLink, url: publica.publicUrl, user_id: userId },
        { onConflict: "codigo" }
      );

    if (erroLink) throw new Error(erroLink.message);

    return `${window.location.origin}/p/${codigoLink}`;
  }

  function abrirWhatsApp(texto: string) {
    const numero = numeroWhats();
    const url = numero
      ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
      : `https://wa.me/?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
  }

  async function baixar() {
    setAviso("");
    setGerando(true);
    setAcao("baixar");

    try {
      const blob = await obterBlob();
      salvarBlob(blob, nomeArquivo());
    } catch {
      setAviso("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGerando(false);
      setAcao(null);
    }
  }

  async function enviarWhatsApp() {
    setAviso("");
    setGerando(true);
    setAcao("whats");

    try {
      const link = await publicar();
      abrirWhatsApp(textoWhats(link));
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : "Erro ao publicar o PDF.";
      setAviso(`Não foi possível publicar o link: ${mensagem}`);
    } finally {
      setGerando(false);
      setAcao(null);
    }
  }

  async function compartilharArquivo() {
    setAviso("");

    if (
      typeof navigator === "undefined" ||
      typeof navigator.share !== "function" ||
      typeof navigator.canShare !== "function"
    ) {
      setAviso(
        "Este aparelho não oferece compartilhamento de arquivo. Use o botão de enviar no WhatsApp."
      );
      return;
    }

    // Se o PDF já está pronto, chama o compartilhamento na mesma batida do clique.
    // É isso que o Safari do iPhone exige.
    if (cache.current && cache.current.chave === chave) {
      const nome = nomeArquivo();
      const arquivo = new File([cache.current.blob], nome, {
        type: "application/pdf",
      });

      if (navigator.canShare({ files: [arquivo] })) {
        try {
          await navigator.share({ files: [arquivo], title: nome });
        } catch (e) {
          if ((e as Error).name !== "AbortError") {
            setAviso(
              "Compartilhamento cancelado ou indisponível. Use o botão de enviar no WhatsApp."
            );
          }
        }
        return;
      }
    }

    setGerando(true);
    setAcao("share");

    try {
      const blob = await obterBlob();
      const nome = nomeArquivo();
      const arquivo = new File([blob], nome, { type: "application/pdf" });

      if (navigator.canShare({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: nome });
      } else {
        setAviso(
          "Este aparelho não anexa arquivo direto. Use o botão de enviar no WhatsApp."
        );
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setAviso(
          "Não foi possível compartilhar. Use o botão de enviar no WhatsApp."
        );
      }
    } finally {
      setGerando(false);
      setAcao(null);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={enviarWhatsApp}
          disabled={gerando}
          className="bg-[#128C7E] text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-[#0E6E63] transition disabled:opacity-60"
        >
          {gerando && acao === "whats" ? "Publicando..." : "Enviar no WhatsApp"}
        </button>

        <button
          type="button"
          onClick={baixar}
          disabled={gerando}
          className="bg-[#C2410C] text-white text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-[#9A3412] transition disabled:opacity-60"
        >
          {gerando && acao === "baixar" ? "Gerando PDF..." : "Baixar PDF"}
        </button>

        <button
          type="button"
          onClick={compartilharArquivo}
          disabled={gerando}
          className="border border-[#D9D2C8] text-[#5A5A5A] text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-white transition disabled:opacity-60"
        >
          {gerando && acao === "share" ? "Preparando..." : "Compartilhar PDF"}
        </button>
      </div>

      {aviso && (
        <p className="text-sm text-[#8A5A32] bg-[#FDF8F2] border border-[#E7D7C6] rounded-lg px-3 py-2">
          {aviso}
        </p>
      )}
    </div>
  );
}
