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
  empresaSubtitulo?: string | null;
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

// Corpo em preto e cinza; terracota fica só nos acentos de marca.
const PRETO = "#111111";
const CINZA_TEXTO = "#444444";
const CINZA_LABEL = "#767676";
const CINZA_LINHA = "#E4E4E4";
const CINZA_FUNDO = "#F5F5F5";
const TERRACOTA = "#C2410C";
const TERRACOTA_LINHA = "#E7D7C6";
const TERRACOTA_FUNDO = "#FDF8F2";
const TERRACOTA_ESCURO = "#8A5A32";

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
    .join("  ·  ");

  // Selo da plataforma: mantém a cor da marca.
  const selo = `
    <div style="display:flex;justify-content:flex-end;margin-bottom:14px;">
      <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border:1px solid ${TERRACOTA_LINHA};border-radius:999px;background:${TERRACOTA_FUNDO};">
        <span style="display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;border-radius:999px;background:${TERRACOTA};color:#FFFFFF;font-size:7px;font-weight:bold;line-height:1;">✓</span>
        <span style="font-size:8px;font-weight:bold;letter-spacing:0.08em;color:${TERRACOTA_ESCURO};text-transform:uppercase;">OrçaPro Digital</span>
      </div>
    </div>`;

  const blocoEmpresa = `
    <div style="display:flex;align-items:flex-start;gap:14px;max-width:68%;">
      ${
        dados.logoUrl
          ? `<img src="${dados.logoUrl}" style="max-height:60px;max-width:140px;object-fit:contain;" />`
          : ""
      }
      <div>
        <p style="margin:0;font-size:19px;font-weight:bold;color:${PRETO};letter-spacing:-0.01em;">${dados.empresa}</p>
        ${
          dados.empresaSubtitulo
            ? `<p style="margin:3px 0 0;font-size:11px;color:${CINZA_TEXTO};line-height:1.45;">${dados.empresaSubtitulo}</p>`
            : ""
        }
        <p style="margin:5px 0 0;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.12em;color:${TERRACOTA};">${rotuloDocumento}</p>
        ${
          info.endereco
            ? `<p style="margin:6px 0 0;font-size:10px;color:${CINZA_LABEL};line-height:1.55;">${info.endereco}</p>`
            : ""
        }
        ${
          linhaContato
            ? `<p style="margin:2px 0 0;font-size:10px;color:${CINZA_LABEL};line-height:1.55;">${linhaContato}</p>`
            : ""
        }
      </div>
    </div>`;

  const divisorDocumento = `
    <table style="width:100%;border-collapse:collapse;margin-bottom:26px;">
      <tr>
        <td style="width:50%;padding:0;vertical-align:middle;">
          <div style="border-top:2px solid ${TERRACOTA};height:0;line-height:0;font-size:0;">&nbsp;</div>
        </td>
        <td style="width:1%;padding:0 16px;white-space:nowrap;text-align:center;vertical-align:middle;">
          <span style="font-size:10px;font-weight:bold;text-transform:uppercase;letter-spacing:0.16em;color:${TERRACOTA};">${rotuloDocumento}</span>
        </td>
        <td style="width:50%;padding:0;vertical-align:middle;">
          <div style="border-top:2px solid ${TERRACOTA};height:0;line-height:0;font-size:0;">&nbsp;</div>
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
    container.style.color = PRETO;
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
            ? `<span style="display:inline-block;padding:2px 6px;border-radius:3px;background:${CINZA_FUNDO};color:${CINZA_TEXTO};font-size:9px;font-weight:bold;letter-spacing:0.04em;text-transform:uppercase;">Material incluso</span>`
            : i.material_incluso === false
            ? `<span style="display:inline-block;padding:2px 6px;border-radius:3px;background:#FFFFFF;color:${CINZA_LABEL};border:1px solid ${CINZA_LINHA};font-size:9px;font-weight:bold;letter-spacing:0.04em;text-transform:uppercase;">Só mão de obra</span>`
            : "";

        return `
        <tr>
          <td style="padding:11px 8px;border-bottom:1px solid ${CINZA_LINHA};font-size:12px;color:${PRETO};">
            ${i.descricao}
            ${material ? `<div style="margin-top:5px;">${material}</div>` : ""}
          </td>
          <td style="padding:11px 8px;border-bottom:1px solid ${CINZA_LINHA};font-size:12px;text-align:center;color:${CINZA_TEXTO};">${Number(
            i.quantidade
          )} ${i.unidade}</td>
          <td style="padding:11px 8px;border-bottom:1px solid ${CINZA_LINHA};font-size:12px;text-align:right;color:${CINZA_TEXTO};">${moeda(
            i.valor_unitario
          )}</td>
          <td style="padding:11px 8px;border-bottom:1px solid ${CINZA_LINHA};font-size:12px;text-align:right;font-weight:bold;color:${PRETO};">${moeda(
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
      <div style="border:1px solid ${CINZA_LINHA};border-radius:6px;padding:16px 18px;margin-bottom:24px;">
        <p style="margin:0 0 8px;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.12em;color:${CINZA_LABEL};">Cliente</p>
        <p style="margin:0;font-size:15px;font-weight:bold;color:${PRETO};">${cli.nome}</p>
        ${linhasCliente
          .map(
            (l) =>
              `<p style="margin:5px 0 0;font-size:11px;color:${PRETO};"><span style="color:${CINZA_LABEL};">${l.rotulo}:</span> ${l.valor}</p>`
          )
          .join("")}
      </div>`;

    const condicoes = [
      dados.validade_dias && !ehOs
        ? `<p style="margin:0 0 7px;font-size:11.5px;color:${PRETO};"><strong>Validade da proposta:</strong> ${dados.validade_dias} dias</p>`
        : "",
      dados.prazo_execucao
        ? `<p style="margin:0 0 7px;font-size:11.5px;color:${PRETO};"><strong>Prazo de execução:</strong> ${dados.prazo_execucao}</p>`
        : "",
      dados.forma_pagamento
        ? `<p style="margin:0 0 7px;font-size:11.5px;color:${PRETO};"><strong>Forma de pagamento:</strong> ${dados.forma_pagamento}</p>`
        : "",
      dados.garantia
        ? `<p style="margin:0 0 7px;font-size:11.5px;color:${PRETO};"><strong>Garantia:</strong> ${dados.garantia}</p>`
        : "",
    ].join("");

    // Bloco de valor: o elemento mais forte da página.
    const blocoTotais = `
      ${
        desconto > 0
          ? `
        <div style="display:flex;justify-content:space-between;font-size:11.5px;color:${CINZA_TEXTO};margin-bottom:5px;">
          <span>Subtotal</span>
          <span>${moeda(subtotal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11.5px;color:${CINZA_TEXTO};margin-bottom:12px;">
          <span>Desconto${dados.desconto_tipo === "percentual" ? ` (${Number(dados.desconto_valor)}%)` : ""}</span>
          <span>- ${moeda(desconto)}</span>
        </div>`
          : ""
      }
      <div style="border-top:2px solid ${PRETO};padding-top:14px;">
        <p style="margin:0;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.14em;color:${CINZA_LABEL};">Valor total</p>
        <p style="margin:8px 0 0;font-size:30px;font-weight:bold;color:${PRETO};letter-spacing:-0.02em;line-height:1;">${moeda(totalFinal)}</p>
      </div>`;

    const htmlDocumento = `
      <div style="position:relative;font-family:Arial, Helvetica, sans-serif;">
        ${selo}
        <div style="position:relative;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;padding-bottom:20px;">
            ${blocoEmpresa}
            <div style="text-align:right;flex-shrink:0;">
              <p style="margin:0;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.12em;color:${CINZA_LABEL};">Data</p>
              <p style="margin:4px 0 0;font-size:13px;font-weight:bold;color:${PRETO};">${dados.data}</p>
            </div>
          </div>
          ${divisorDocumento}
          <h1 style="margin:0 0 18px;font-size:17px;font-weight:bold;color:${PRETO};letter-spacing:-0.01em;line-height:1.3;">${dados.titulo}</h1>
          ${blocoCliente}
          ${
            dados.escopo
              ? `<div style="margin-bottom:24px;">
                  <p style="margin:0 0 8px;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.12em;color:${CINZA_LABEL};">Escopo do serviço</p>
                  <p style="margin:0;font-size:12px;line-height:1.65;color:${PRETO};white-space:pre-wrap;">${dados.escopo}</p>
                </div>`
              : ""
          }
          <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
            <thead>
              <tr style="background:${CINZA_FUNDO};">
                <th style="padding:9px 8px;text-align:left;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.1em;color:${CINZA_LABEL};border-bottom:1px solid ${CINZA_LINHA};">Descrição</th>
                <th style="padding:9px 8px;text-align:center;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.1em;color:${CINZA_LABEL};border-bottom:1px solid ${CINZA_LINHA};">Qtd</th>
                <th style="padding:9px 8px;text-align:right;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.1em;color:${CINZA_LABEL};border-bottom:1px solid ${CINZA_LINHA};">Valor un.</th>
                <th style="padding:9px 8px;text-align:right;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.1em;color:${CINZA_LABEL};border-bottom:1px solid ${CINZA_LINHA};">Total</th>
              </tr>
            </thead>
            <tbody>${linhasItens}</tbody>
          </table>
          <div style="background:${CINZA_FUNDO};border:1px solid ${CINZA_LINHA};border-radius:6px;padding:18px 20px;margin-bottom:28px;">
            ${blocoTotais}
          </div>
          ${
            condicoes
              ? `<div style="margin-bottom:28px;">
                  <p style="margin:0 0 10px;font-size:9px;font-weight:bold;text-transform:uppercase;letter-spacing:0.12em;color:${CINZA_LABEL};">Condições</p>
                  ${condicoes}
                </div>`
              : ""
          }
          <div style="border-top:1px solid ${CINZA_LINHA};padding-top:16px;margin-top:32px;">
            <div style="display:flex;gap:40px;">
              <div style="flex:1;text-align:center;">
                ${
                  dados.assinaturaUrl
                    ? `<img src="${dados.assinaturaUrl}" style="max-height:52px;max-width:180px;object-fit:contain;margin:0 auto 4px;display:block;" />`
                    : `<div style="height:52px;"></div>`
                }
                <div style="border-top:1px solid #999999;padding-top:6px;">
                  <p style="margin:0;font-size:10px;color:${CINZA_LABEL};">${dados.empresa}</p>
                </div>
              </div>
              <div style="flex:1;text-align:center;">
                <div style="height:52px;"></div>
                <div style="border-top:1px solid #999999;padding-top:6px;">
                  <p style="margin:0;font-size:10px;color:${CINZA_LABEL};">${cli.nome}</p>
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
        <div style="position:relative;font-family:Arial, Helvetica, sans-serif;">
          ${selo}
          <div style="position:relative;">
            <div style="border-bottom:2px solid ${TERRACOTA};padding-bottom:14px;margin-bottom:24px;">
              <p style="margin:0;font-size:10px;color:${CINZA_LABEL};">${dados.empresa}</p>
              <p style="margin:4px 0 0;font-size:18px;font-weight:bold;color:${PRETO};">Registro fotográfico</p>
              <p style="margin:5px 0 0;font-size:11px;color:${CINZA_TEXTO};">${dados.titulo}  ·  ${cli.nome}  ·  ${dados.data}</p>
              ${
                linhaContato
                  ? `<p style="margin:3px 0 0;font-size:10px;color:${CINZA_LABEL};">${linhaContato}</p>`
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
                      <div style="width:100%;height:300px;overflow:hidden;border:1px solid ${CINZA_LINHA};border-radius:6px;">
                        <img src="${foto.url}" style="width:100%;height:100%;object-fit:cover;display:block;" />
                      </div>
                      <p style="margin:7px 0 0;font-size:10px;color:${CINZA_TEXTO};text-align:center;line-height:1.45;">${legenda}</p>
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
