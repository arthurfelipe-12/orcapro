"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/* ---------------- utilitários de animação ---------------- */

function useRevelar<T extends HTMLElement>(ativo = true) {
  const ref = useRef<T>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (!ativo) return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) {
          setVisivel(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -60px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ativo]);

  return { ref, visivel };
}

function Revelar({
  children,
  delay = 0,
  y = 26,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const { ref, visivel } = useRevelar<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visivel ? 1 : 0,
        transform: visivel ? "none" : `translateY(${y}px)`,
        transition: `opacity .8s cubic-bezier(.22,1,.36,1) ${delay}ms, transform .8s cubic-bezier(.22,1,.36,1) ${delay}ms`,
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

function Contador({
  alvo,
  sufixo = "",
  prefixo = "",
  duracao = 1500,
}: {
  alvo: number;
  sufixo?: string;
  prefixo?: string;
  duracao?: number;
}) {
  const { ref, visivel } = useRevelar<HTMLSpanElement>();
  const [valor, setValor] = useState(0);

  useEffect(() => {
    if (!visivel) return;
    let raf = 0;
    const inicio = performance.now();
    const passo = (t: number) => {
      const p = Math.min((t - inicio) / duracao, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setValor(Math.round(alvo * eased));
      if (p < 1) raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [visivel, alvo, duracao]);

  return (
    <span ref={ref}>
      {prefixo}
      {valor}
      {sufixo}
    </span>
  );
}

/* ---------------- página ---------------- */

export default function Home() {
  const router = useRouter();
  const [rolado, setRolado] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [faqAberto, setFaqAberto] = useState<number | null>(0);
  const cartaoRef = useRef<HTMLDivElement>(null);

  function escolherPlano(plano: "mensal" | "anual") {
    localStorage.setItem("plano_escolhido", plano);
    router.push("/cadastro");
  }

  useEffect(() => {
    function aoRolar() {
      const y = window.scrollY;
      setRolado(y > 12);
      const altura = document.body.scrollHeight - window.innerHeight;
      setProgresso(altura > 0 ? Math.min(y / altura, 1) : 0);
    }
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  function inclinar(e: React.MouseEvent<HTMLDivElement>) {
    const el = cartaoRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1100px) rotateY(${px * 7}deg) rotateX(${-py * 7}deg) translateY(-4px)`;
  }

  function desinclinar() {
    const el = cartaoRef.current;
    if (el) el.style.transform = "perspective(1100px) rotateY(0) rotateX(0)";
  }

  const itensProposta = [
    { nome: "Instalação de 12 pontos de tomada", qtd: "12 un × R$ 95,00", valor: "R$ 1.140,00" },
    { nome: "Troca do quadro de distribuição", qtd: "1 un × R$ 780,00", valor: "R$ 780,00" },
    { nome: "Passagem de infraestrutura", qtd: "45 m × R$ 28,00", valor: "R$ 1.260,00" },
  ];

  const recursos = [
    {
      t: "Cálculo sem erro",
      d: "Custo de material, mão de obra e margem calculados automaticamente. Sem conta de cabeça.",
      icone: "M9 7h6m-6 4h6m-6 4h4M5 3h14a1 1 0 011 1v16a1 1 0 01-1 1H5a1 1 0 01-1-1V4a1 1 0 011-1z",
    },
    {
      t: "PDF com sua logo",
      d: "Proposta com a identidade do seu negócio, pronta para imprimir ou enviar.",
      icone: "M7 21V7a2 2 0 012-2h4l6 6v10a2 2 0 01-2 2H9a2 2 0 01-2-2zM13 5v6h6",
    },
    {
      t: "Lucro visível",
      d: "Custo interno, lucro real e margem em cada orçamento. Alerta quando a margem está baixa.",
      icone: "M3 17l5-5 4 4 8-8M21 8V4h-4",
    },
    {
      t: "Ordem de serviço",
      d: "Transforme a proposta aprovada em ordem de serviço com escopo, prazo e responsáveis.",
      icone: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 3h6v4H9V3zM9 12h6M9 16h4",
    },
    {
      t: "Direto no WhatsApp",
      d: "Mensagem pronta com os dados da proposta. Você só anexa o PDF e envia.",
      icone: "M8 12h8M8 16h5M21 11.5a8.5 8.5 0 01-12.4 7.6L3 21l1.9-5.6A8.5 8.5 0 1121 11.5z",
    },
    {
      t: "Histórico organizado",
      d: "Cada cliente e cada serviço salvo. Você reabre um orçamento antigo em segundos.",
      icone: "M12 8v4l3 2M21 12a9 9 0 11-3.5-7.1M21 3v5h-5",
    },
  ];

  const passos = [
    {
      n: "01",
      t: "Monte a proposta",
      d: "Adicione serviços, quantidades e materiais. O OrçaPro calcula o total na hora.",
    },
    {
      n: "02",
      t: "Veja o lucro real",
      d: "Informe o custo interno e descubra a margem antes de fechar o serviço.",
    },
    {
      n: "03",
      t: "Envie e execute",
      d: "Baixe o PDF com sua logo, gere a ordem de serviço e envie no WhatsApp.",
    },
  ];

  const faq = [
    {
      p: "Preciso de cartão de crédito para testar?",
      r: "Não. O teste de 30 dias é liberado no cadastro, sem cartão e sem cobrança automática no fim do período.",
    },
    {
      p: "Funciona no celular dentro da obra?",
      r: "Sim. A interface foi montada para uso em pé, com o celular na mão, com campos grandes e poucos toques por tela.",
    },
    {
      p: "A ordem de serviço vem junto com o orçamento?",
      r: "Sim. Depois que o cliente aprova a proposta, você gera a ordem de serviço com o mesmo escopo, sem redigitar nada.",
    },
    {
      p: "Posso colocar a logo da minha empresa?",
      r: "Sim. Você sobe a logo uma vez e todo PDF sai com a identidade do seu negócio.",
    },
    {
      p: "Consigo cancelar quando quiser?",
      r: "Sim. A assinatura é mensal ou anual, sem fidelidade e sem multa de cancelamento.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFBF8] text-[#1A1A1A] antialiased overflow-x-hidden">
      {/* animações e base */}
      <style>{`
        @keyframes flutuar { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-12px) } }
        @keyframes pulsar { 0%,100% { opacity:.55; transform: scale(1) } 50% { opacity:1; transform: scale(1.4) } }
        @keyframes brilhar { 0% { transform: translateX(-120%) skewX(-18deg) } 100% { transform: translateX(220%) skewX(-18deg) } }
        @keyframes deslizarFundo { 0% { background-position: 0% 50% } 50% { background-position: 100% 50% } 100% { background-position: 0% 50% } }
        .anim-flutuar { animation: flutuar 7s ease-in-out infinite }
        .anim-pulsar { animation: pulsar 2.6s ease-in-out infinite }
        .botao-brilho { position: relative; overflow: hidden; }
        .botao-brilho::after {
          content: ""; position: absolute; top: 0; left: 0; width: 45%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.45), transparent);
          transform: translateX(-120%) skewX(-18deg);
        }
        .botao-brilho:hover::after { animation: brilhar .9s ease }
        .fundo-malha {
          background-image:
            radial-gradient(at 12% 18%, rgba(194,65,12,.13) 0px, transparent 55%),
            radial-gradient(at 88% 6%, rgba(154,52,18,.10) 0px, transparent 50%),
            radial-gradient(at 70% 82%, rgba(232,220,207,.55) 0px, transparent 55%);
          background-size: 200% 200%;
          animation: deslizarFundo 22s ease infinite;
        }
        .grade-fundo {
          background-image:
            linear-gradient(rgba(26,26,26,.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(26,26,26,.045) 1px, transparent 1px);
          background-size: 56px 56px;
          mask-image: radial-gradient(ellipse 70% 60% at 50% 0%, #000 40%, transparent 100%);
          -webkit-mask-image: radial-gradient(ellipse 70% 60% at 50% 0%, #000 40%, transparent 100%);
        }
        .cartao-3d { transition: transform .35s cubic-bezier(.22,1,.36,1), box-shadow .35s ease }
        @media (prefers-reduced-motion: reduce) {
          .anim-flutuar, .anim-pulsar, .fundo-malha { animation: none !important }
          .cartao-3d { transition: none !important }
        }
      `}</style>

      {/* barra de progresso */}
      <div
        className="fixed top-0 left-0 h-[2px] bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#9A3412] z-[60]"
        style={{ width: `${progresso * 100}%`, transition: "width .1s linear" }}
      />

      {/* HEADER */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          rolado
            ? "bg-[#FDFBF8]/85 backdrop-blur-xl border-b border-[#EDE7DF] shadow-[0_1px_20px_-8px_rgba(26,26,26,.18)]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div
          className={`max-w-6xl mx-auto px-6 flex items-center justify-between transition-all duration-300 ${
            rolado ? "py-3" : "py-5"
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#C2410C] to-[#9A3412] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-300">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <span className="text-lg font-bold tracking-tight">OrçaPro</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {[
              { href: "#como-funciona", label: "Como funciona" },
              { href: "#recursos", label: "Recursos" },
              { href: "#preco", label: "Preço" },
              { href: "#faq", label: "Dúvidas" },
            ].map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="relative text-sm text-[#5A5A5A] hover:text-[#C2410C] transition px-3 py-2 group"
              >
                {l.label}
                <span className="absolute left-3 right-3 -bottom-0.5 h-[1.5px] bg-[#C2410C] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-300" />
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-[#5A5A5A] hover:text-[#C2410C] transition hidden sm:block px-2"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="botao-brilho bg-[#C2410C] text-white text-sm font-medium px-5 py-2.5 rounded-lg hover:bg-[#9A3412] hover:shadow-[0_8px_24px_-8px_rgba(194,65,12,.7)] hover:-translate-y-0.5 transition-all duration-300"
            >
              Criar conta grátis
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative isolate">
        <div className="absolute inset-0 -z-10 fundo-malha" />
        <div className="absolute inset-0 -z-10 grade-fundo" />

        <div className="max-w-6xl mx-auto px-6 pt-14 pb-20 md:pt-20 md:pb-28 grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <Revelar>
              <div className="inline-flex items-center gap-2 border border-[#E8DCCF] bg-white/80 backdrop-blur text-[#C2410C] text-[11px] font-semibold tracking-widest px-3 py-1.5 rounded-full mb-7 shadow-sm">
                <span className="relative flex w-1.5 h-1.5">
                  <span className="absolute inline-flex w-full h-full rounded-full bg-[#C2410C] anim-pulsar" />
                  <span className="relative inline-flex w-1.5 h-1.5 rounded-full bg-[#C2410C]" />
                </span>
                FEITO PARA QUEM FAZ OBRA
              </div>
            </Revelar>

            <Revelar delay={80}>
              <h1 className="text-4xl md:text-5xl lg:text-[3.5rem] font-bold leading-[1.06] tracking-tight">
                Orçamento profissional em minutos.{" "}
                <span className="bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#9A3412] bg-clip-text text-transparent">
                  Sem caderno, sem Word.
                </span>
              </h1>
            </Revelar>

            <Revelar delay={160}>
              <p className="text-[#5A5A5A] text-lg leading-relaxed mt-6 max-w-lg">
                O OrçaPro é o app de orçamentos para empresas de reforma que não querem perder obra
                por demora. Monte a proposta, controle a margem real, gere a ordem de serviço e envie
                direto no WhatsApp do cliente.
              </p>
            </Revelar>

            <Revelar delay={240}>
              <div className="flex flex-col sm:flex-row gap-3 mt-9">
                <Link
                  href="/cadastro"
                  className="botao-brilho bg-[#C2410C] text-white font-medium px-7 py-3.5 rounded-lg text-center hover:bg-[#9A3412] hover:shadow-[0_12px_32px_-10px_rgba(194,65,12,.75)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                >
                  Começar grátis por 30 dias
                </Link>
                <Link
                  href="/login"
                  className="border border-[#1A1A1A] text-[#1A1A1A] font-medium px-7 py-3.5 rounded-lg text-center hover:bg-[#1A1A1A] hover:text-white hover:-translate-y-0.5 active:translate-y-0 transition-all duration-300"
                >
                  Já tenho conta
                </Link>
              </div>
            </Revelar>

            <Revelar delay={320}>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-9 text-sm text-[#5A5A5A]">
                {[
                  "Sem cartão de crédito",
                  "Feito para usar no celular",
                  "PDF com sua logo",
                  "Orçamento e ordem de serviço",
                ].map((item) => (
                  <span key={item} className="flex items-center gap-1.5">
                    <svg className="w-4 h-4 text-[#C2410C] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    {item}
                  </span>
                ))}
              </div>
            </Revelar>
          </div>

          {/* MOCKUP */}
          <Revelar delay={200} y={40}>
            <div className="relative">
              <div className="absolute -inset-6 -z-10 bg-gradient-to-tr from-[#FDF0E8] via-transparent to-[#F5EFE7] blur-2xl rounded-[2rem]" />

              <div
                ref={cartaoRef}
                onMouseMove={inclinar}
                onMouseLeave={desinclinar}
                className="cartao-3d bg-white rounded-2xl shadow-[0_30px_80px_-24px_rgba(26,26,26,.28)] border border-[#EDE7DF] p-6 max-w-md mx-auto"
              >
                <div className="flex items-start justify-between pb-5 border-b border-[#F0EBE4]">
                  <div>
                    <p className="font-semibold text-[#1A1A1A]">JR Elétrica</p>
                    <p className="text-xs text-[#8A8A8A] mt-0.5">Proposta #0042</p>
                  </div>
                  <span className="text-[10px] font-medium text-[#C2410C] bg-[#FDF0E8] px-2.5 py-1 rounded-full">
                    Enviado
                  </span>
                </div>

                <div className="py-5 border-b border-[#F0EBE4]">
                  <p className="text-[10px] uppercase tracking-wider text-[#8A8A8A] mb-1">Cliente</p>
                  <p className="text-sm font-medium text-[#1A1A1A]">Marta Ribeiro</p>
                  <p className="text-xs text-[#8A8A8A] mt-0.5">Rua das Acácias, 240 — Apto 71</p>
                </div>

                <div className="py-5">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#F0EBE4]">
                    <p className="text-[10px] uppercase tracking-wider text-[#8A8A8A]">Serviço</p>
                    <p className="text-[10px] uppercase tracking-wider text-[#8A8A8A]">Qtd × Valor un.</p>
                  </div>
                  <div className="space-y-4">
                    {itensProposta.map((item) => (
                      <div key={item.nome} className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-sm text-[#1A1A1A] leading-snug">{item.nome}</p>
                          <p className="text-xs text-[#8A8A8A] mt-0.5">{item.qtd}</p>
                        </div>
                        <p className="text-sm font-medium text-[#1A1A1A] whitespace-nowrap">{item.valor}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between py-4 border-t border-[#F0EBE4]">
                  <p className="text-sm text-[#5A5A5A]">Total</p>
                  <p className="text-xl font-bold text-[#1A1A1A]">R$ 3.180,00</p>
                </div>

                <div className="pt-2">
                  <div className="bg-[#FDFBF8] border border-[#EDE7DF] rounded-lg px-3 py-2.5 text-center">
                    <p className="text-xs text-[#5A5A5A]">Proposta válida por 15 dias</p>
                  </div>
                </div>
              </div>

              <div className="anim-flutuar absolute -bottom-5 left-1/2 -translate-x-1/2 bg-white border border-[#EDE7DF] shadow-lg rounded-full px-4 py-2 flex items-center gap-2 whitespace-nowrap">
                <svg className="w-4 h-4 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.5 14.4c-.3-.2-1.7-.9-2-1-.3-.1-.5-.2-.7.2-.2.3-.7 1-.9 1.2-.2.2-.3.2-.6.1-1.7-.9-2.9-1.6-4-3.6-.3-.5.3-.5.8-1.5.1-.2 0-.4 0-.5 0-.2-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.2.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.5.7.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.2-.5-.3z" />
                  <path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.4 1.3 4.9L2 22l5.3-1.3c1.4.8 3 1.3 4.7 1.3 5.5 0 10-4.5 10-10S17.5 2 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3C4 15 3.6 13.5 3.6 12 3.6 7.4 7.4 3.6 12 3.6S20.4 7.4 20.4 12 16.6 20.2 12 20.2z" />
                </svg>
                <span className="text-xs font-medium text-[#1A1A1A]">Enviado no WhatsApp</span>
              </div>
            </div>
          </Revelar>
        </div>

        {/* faixa de números */}
        <div className="max-w-6xl mx-auto px-6 pb-16">
          <Revelar delay={120}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-[#EDE7DF] rounded-2xl overflow-hidden border border-[#EDE7DF]">
              {[
                { valor: <Contador alvo={30} sufixo=" dias" />, rotulo: "grátis para testar" },
                { valor: <Contador alvo={3} sufixo=" min" />, rotulo: "para montar a proposta" },
                { valor: <Contador alvo={100} sufixo="%" />, rotulo: "no celular, dentro da obra" },
                { valor: <Contador alvo={0} prefixo="R$ " />, rotulo: "para começar hoje" },
              ].map((n, i) => (
                <div key={i} className="bg-white px-5 py-7 text-center">
                  <p className="text-2xl md:text-3xl font-bold text-[#C2410C]">{n.valor}</p>
                  <p className="text-xs text-[#8A8A8A] mt-1.5 leading-snug">{n.rotulo}</p>
                </div>
              ))}
            </div>
          </Revelar>
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="border-t border-[#EDE7DF] bg-white py-20 md:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <Revelar>
            <div className="max-w-2xl mb-14">
              <p className="text-[11px] font-semibold tracking-widest text-[#C2410C] mb-3">COMO FUNCIONA</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                Três passos entre você e o cliente
              </h2>
            </div>
          </Revelar>

          <div className="grid md:grid-cols-3 gap-6">
            {passos.map((p, i) => (
              <Revelar key={p.n} delay={i * 110}>
                <div className="group h-full relative border border-[#EDE7DF] rounded-2xl p-7 bg-[#FDFBF8] hover:bg-white hover:border-[#E8DCCF] hover:shadow-[0_20px_40px_-26px_rgba(26,26,26,.35)] hover:-translate-y-1 transition-all duration-300">
                  <p className="text-4xl font-bold bg-gradient-to-br from-[#E8DCCF] to-[#F5EFE7] bg-clip-text text-transparent mb-4 group-hover:from-[#C2410C] group-hover:to-[#EA580C] transition-all duration-300">
                    {p.n}
                  </p>
                  <h3 className="text-lg font-semibold mb-2">{p.t}</h3>
                  <p className="text-[#5A5A5A] text-sm leading-relaxed">{p.d}</p>
                </div>
              </Revelar>
            ))}
          </div>
        </div>
      </section>

      {/* RECURSOS */}
      <section id="recursos" className="py-20 md:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <Revelar>
            <div className="max-w-2xl mb-14">
              <p className="text-[11px] font-semibold tracking-widest text-[#C2410C] mb-3">RECURSOS</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                O que você resolve com o OrçaPro
              </h2>
            </div>
          </Revelar>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recursos.map((r, i) => (
              <Revelar key={r.t} delay={(i % 3) * 90}>
                <div className="group h-full bg-white border border-[#EDE7DF] rounded-xl p-6 hover:border-[#C2410C]/40 hover:shadow-[0_18px_40px_-28px_rgba(194,65,12,.55)] hover:-translate-y-1 transition-all duration-300">
                  <div className="w-9 h-9 rounded-lg bg-[#FDF0E8] flex items-center justify-center mb-4 group-hover:bg-[#C2410C] transition-colors duration-300">
                    <svg
                      className="w-4.5 h-4.5 text-[#C2410C] group-hover:text-white transition-colors duration-300"
                      style={{ width: 18, height: 18 }}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={r.icone} />
                    </svg>
                  </div>
                  <h3 className="font-semibold mb-2">{r.t}</h3>
                  <p className="text-sm text-[#5A5A5A] leading-relaxed">{r.d}</p>
                </div>
              </Revelar>
            ))}
          </div>
        </div>
      </section>

      {/* PREÇO */}
      <section id="preco" className="bg-white border-y border-[#EDE7DF] py-20 md:py-24">
        <div className="max-w-4xl mx-auto px-6">
          <Revelar>
            <div className="text-center mb-14">
              <p className="text-[11px] font-semibold tracking-widest text-[#C2410C] mb-3">PREÇO</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Um preço, tudo incluído</h2>
              <p className="text-[#5A5A5A] mt-4">Comece grátis por 30 dias. Cancele quando quiser.</p>
            </div>
          </Revelar>

          <div className="grid md:grid-cols-2 gap-6 items-start">
            <Revelar delay={60}>
              <div className="border border-[#EDE7DF] rounded-2xl p-8 bg-[#FDFBF8] hover:border-[#D9D2C8] hover:shadow-[0_20px_44px_-30px_rgba(26,26,26,.4)] transition-all duration-300">
                <h3 className="font-semibold">Mensal</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-sm text-[#8A8A8A]">R$</span>
                  <span className="text-4xl font-bold">49,99</span>
                  <span className="text-sm text-[#8A8A8A] ml-1">por mês</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm text-[#5A5A5A]">
                  {[
                    "Orçamentos ilimitados",
                    "Ordens de serviço ilimitadas",
                    "PDF com sua logo",
                    "Mensagem automática no WhatsApp",
                    "Envio por WhatsApp",
                  ].map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <svg className="w-4 h-4 text-[#C2410C] mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      {b}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => escolherPlano("mensal")}
                  className="block w-full text-center mt-8 py-3 rounded-lg border border-[#1A1A1A] font-medium hover:bg-[#1A1A1A] hover:text-white hover:-translate-y-0.5 transition-all duration-300"
                >
                  Começar agora
                </button>
              </div>
            </Revelar>

            <Revelar delay={140}>
              <div className="relative border-2 border-[#C2410C] rounded-2xl p-8 bg-gradient-to-br from-white via-[#FFFCFA] to-[#FDF0E8] shadow-[0_24px_60px_-32px_rgba(194,65,12,.55)] md:-mt-3 md:scale-[1.02] hover:shadow-[0_30px_70px_-30px_rgba(194,65,12,.65)] transition-all duration-300">
                <span className="absolute -top-3 left-8 bg-gradient-to-r from-[#C2410C] to-[#EA580C] text-white text-[11px] font-medium px-3 py-1 rounded-full shadow-sm">
                  Mais popular
                </span>
                <h3 className="font-semibold">Anual</h3>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-sm text-[#8A8A8A]">R$</span>
                  <span className="text-4xl font-bold">499,99</span>
                  <span className="text-sm text-[#8A8A8A] ml-1">por ano</span>
                </div>
                <p className="text-sm text-[#C2410C] font-medium mt-2">Economize R$ 99,89</p>
                <ul className="mt-6 space-y-3 text-sm text-[#5A5A5A]">
                  {["Tudo do plano mensal", "2 meses grátis", "Suporte prioritário", "Relatórios avançados"].map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <svg className="w-4 h-4 text-[#C2410C] mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      {b}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => escolherPlano("anual")}
                  className="botao-brilho block w-full text-center mt-8 py-3 rounded-lg bg-[#C2410C] text-white font-medium hover:bg-[#9A3412] hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-12px_rgba(194,65,12,.8)] transition-all duration-300"
                >
                  Começar agora
                </button>
              </div>
            </Revelar>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 md:py-24">
        <div className="max-w-3xl mx-auto px-6">
          <Revelar>
            <div className="text-center mb-12">
              <p className="text-[11px] font-semibold tracking-widest text-[#C2410C] mb-3">DÚVIDAS</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Perguntas frequentes</h2>
            </div>
          </Revelar>

          <div className="space-y-3">
            {faq.map((item, i) => {
              const aberto = faqAberto === i;
              return (
                <Revelar key={item.p} delay={i * 60}>
                  <div
                    className={`bg-white border rounded-xl overflow-hidden transition-colors duration-300 ${
                      aberto ? "border-[#C2410C]/40" : "border-[#EDE7DF]"
                    }`}
                  >
                    <button
                      onClick={() => setFaqAberto(aberto ? null : i)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-sm font-medium text-[#1A1A1A]">{item.p}</span>
                      <svg
                        className={`w-4 h-4 text-[#C2410C] shrink-0 transition-transform duration-300 ${
                          aberto ? "rotate-45" : ""
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14M5 12h14" />
                      </svg>
                    </button>
                    <div
                      className="grid transition-all duration-300 ease-out"
                      style={{
                        gridTemplateRows: aberto ? "1fr" : "0fr",
                        opacity: aberto ? 1 : 0,
                      }}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-4 text-sm text-[#5A5A5A] leading-relaxed">{item.r}</p>
                      </div>
                    </div>
                  </div>
                </Revelar>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="pb-20">
        <div className="max-w-6xl mx-auto px-6">
          <Revelar>
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1A1A1A] via-[#2A1A10] to-[#3D1F0C] px-8 py-14 md:px-14 text-center">
              <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#C2410C]/25 blur-3xl anim-flutuar" />
              <div className="absolute -bottom-28 -left-20 w-72 h-72 rounded-full bg-[#EA580C]/20 blur-3xl anim-flutuar" style={{ animationDelay: "1.5s" }} />

              <div className="relative">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight">
                  A próxima obra pode começar com um orçamento pronto.
                </h2>
                <p className="text-[#D9D2C8] mt-4 max-w-xl mx-auto">
                  30 dias grátis, sem cartão. Você só precisa do celular e do nome do cliente.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center mt-9">
                  <Link
                    href="/cadastro"
                    className="botao-brilho bg-[#C2410C] text-white font-medium px-7 py-3.5 rounded-lg hover:bg-[#EA580C] hover:-translate-y-0.5 transition-all duration-300"
                  >
                    Criar conta grátis
                  </Link>
                  <Link
                    href="#preco"
                    className="border border-white/25 text-white font-medium px-7 py-3.5 rounded-lg hover:bg-white/10 hover:-translate-y-0.5 transition-all duration-300"
                  >
                    Ver planos
                  </Link>
                </div>
              </div>
            </div>
          </Revelar>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#EDE7DF] bg-white">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid md:grid-cols-3 gap-10">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#C2410C] to-[#9A3412] flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <span className="font-bold text-sm">OrçaPro</span>
              </div>
              <p className="text-xs text-[#8A8A8A] leading-relaxed max-w-xs">
                Orçamentos e ordens de serviço para quem faz obra. Feito para eletricistas, pintores,
                pedreiros e prestadores autônomos.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider text-[#1A1A1A] uppercase mb-3">Produto</p>
              <ul className="space-y-2 text-sm text-[#5A5A5A]">
                <li><a href="#como-funciona" className="hover:text-[#C2410C] transition">Como funciona</a></li>
                <li><a href="#recursos" className="hover:text-[#C2410C] transition">Recursos</a></li>
                <li><a href="#preco" className="hover:text-[#C2410C] transition">Preço</a></li>
                <li><a href="#faq" className="hover:text-[#C2410C] transition">Dúvidas</a></li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider text-[#1A1A1A] uppercase mb-3">Conta</p>
              <ul className="space-y-2 text-sm text-[#5A5A5A]">
                <li><Link href="/cadastro" className="hover:text-[#C2410C] transition">Criar conta</Link></li>
                <li><Link href="/login" className="hover:text-[#C2410C] transition">Entrar</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#EDE7DF] flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-xs text-[#8A8A8A]">© 2026 OrçaPro. Todos os direitos reservados.</p>
            <p className="text-xs text-[#8A8A8A]">Feito para quem faz obra.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
