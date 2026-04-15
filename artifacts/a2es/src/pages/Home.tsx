import { Link } from "wouter";
import { ArrowRight, Cpu, Leaf, TrendingDown, FileText, BarChart2, MessageSquare, CheckCircle, Zap, ShieldCheck, Factory } from "lucide-react";

const stats = [
  { value: "até 40%", label: "Redução no Consumo Elétrico" },
  { value: "até 35%", label: "Redução de Emissões CO₂" },
  { value: "18–36", label: "Meses de Payback Médio" },
  { value: "100%", label: "Compatível com BNDES" },
];

const solutions = [
  {
    icon: Cpu,
    title: "Diagnóstico com IA",
    description: "Envie uma foto ou descreva a máquina. A IA identifica o equipamento, estima consumo, CO₂ e detecta ineficiências automaticamente.",
    href: "/scan",
    cta: "Iniciar diagnóstico",
  },
  {
    icon: BarChart2,
    title: "Dashboard ESG",
    description: "Visualize o inventário de ativos com indicadores de eficiência, histórico de emissões e prioridades de modernização em tempo real.",
    href: "/dashboard",
    cta: "Ver dashboard",
  },
  {
    icon: FileText,
    title: "Relatório para Financiamento",
    description: "Gere automaticamente relatórios técnicos e ESG formatados para submissão a linhas de crédito sustentável do BNDES e bancos de fomento.",
    href: "/equipment",
    cta: "Ver exemplo",
  },
  {
    icon: MessageSquare,
    title: "Especialista Disponível 24h",
    description: "Converse em tempo real com nossa IA especialista em eficiência energética industrial, retrofit e regulamentações ESG brasileiras.",
    href: "/chat",
    cta: "Iniciar consulta",
  },
];

const steps = [
  {
    number: "01",
    title: "Cadastre o equipamento",
    description: "Envie uma foto da placa de identificação ou descreva a máquina. Adicione dados de operação como horas de uso e setor.",
  },
  {
    number: "02",
    title: "Receba o diagnóstico de IA",
    description: "Em segundos, a IA analisa o equipamento, estima consumo energético, pegada de carbono e potencial de economia.",
  },
  {
    number: "03",
    title: "Priorize o retrofit",
    description: "O dashboard ESG organiza automaticamente os ativos por nível de urgência, ROI e impacto ambiental.",
  },
  {
    number: "04",
    title: "Obtenha financiamento",
    description: "Gere relatórios técnicos prontos para submissão ao BNDES Eficiência e demais linhas de crédito sustentável.",
  },
];

const benefits = [
  "Análise de motores, compressores, chillers, esteiras e mais de 50 tipos de equipamentos industriais",
  "Conformidade com taxonomia ESG brasileira e métricas de relatório GRI",
  "Integração com PROCEL, ABNT NBR e requisitos de certificação ISO 50001",
  "Estimativas de ROI e payback baseadas em tarifas energéticas regionais",
  "Histórico de emissões e metas de redução com acompanhamento mensal",
  "Relatórios prontos para auditoria, investidores e órgãos regulatórios",
];

export default function Home() {
  return (
    <div className="flex-1 flex flex-col">

      {/* HERO */}
      <section className="bg-white pt-8 pb-0 overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center min-h-[480px]">
            {/* Left */}
            <div className="py-12">
              <div className="inline-flex items-center gap-2 bg-green-50 border border-green-200 text-[#007A33] text-xs font-semibold px-3 py-1.5 mb-6">
                <span className="w-2 h-2 rounded-full bg-[#00B140] animate-pulse" />
                Plataforma de Eficiência Industrial com IA
              </div>
              <h1 className="text-4xl lg:text-5xl font-black text-[#333333] leading-tight tracking-tight mb-6">
                Transforme suas<br />
                <span className="text-[#00B140]">Máquinas Legadas</span><br />
                em Ativos Inteligentes
              </h1>
              <p className="text-base text-gray-500 leading-relaxed max-w-lg mb-8">
                MaquinAI é a espinha dorsal digital para a sustentabilidade industrial de PMEs brasileiras. 
                Diagnostique ineficiências, priorize retrofits e acesse financiamento BNDES com relatórios gerados por IA.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/scan" className="no-underline">
                  <button className="flex items-center gap-2 bg-[#00B140] hover:bg-[#007A33] text-white font-semibold px-7 py-3.5 text-sm transition-colors">
                    Analisar Equipamento
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
                <Link href="/dashboard" className="no-underline">
                  <button className="flex items-center gap-2 border border-gray-300 hover:border-[#00B140] text-[#333333] hover:text-[#00B140] font-semibold px-7 py-3.5 text-sm transition-colors bg-white">
                    Ver Dashboard ESG
                  </button>
                </Link>
              </div>
            </div>

            {/* Right — visual panel */}
            <div className="hidden lg:block h-full min-h-[480px] relative bg-[#007A33] overflow-hidden">
              {/* decorative pattern */}
              <div className="absolute inset-0">
                <div className="absolute top-0 right-0 w-64 h-64 bg-[#00B140]/30 rounded-full -translate-y-32 translate-x-32" />
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#00B140]/20 rounded-full translate-y-24 -translate-x-24" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 border border-white/10 rounded-full" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 border border-white/10 rounded-full" />
              </div>
              {/* content */}
              <div className="relative z-10 p-10 h-full flex flex-col justify-center gap-4">
                {[
                  { icon: Zap, label: "Consumo identificado", value: "55 kW · 4.656 kWh/mês" },
                  { icon: Leaf, label: "Emissão estimada", value: "380 kg CO₂/mês" },
                  { icon: TrendingDown, label: "Potencial de economia", value: "Até R$ 1.200/mês" },
                  { icon: ShieldCheck, label: "Nível de eficiência", value: "Ineficiente — Retrofit prioritário" },
                ].map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-start gap-4 bg-white/10 backdrop-blur-sm border border-white/15 p-4">
                    <div className="w-9 h-9 bg-[#00B140] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <p className="text-white/60 text-xs font-medium uppercase tracking-wide">{label}</p>
                      <p className="text-white font-semibold text-sm mt-0.5">{value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS BAR */}
      <section className="bg-[#333333] py-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map(({ value, label }) => (
              <div key={label} className="text-center">
                <p className="text-3xl font-black text-[#00B140]">{value}</p>
                <p className="text-gray-400 text-xs font-medium mt-1 uppercase tracking-wide">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SOLUTIONS */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="mb-12">
            <p className="text-[#00B140] text-xs font-bold uppercase tracking-widest mb-2">Soluções</p>
            <h2 className="text-3xl font-black text-[#333333] leading-tight">
              Uma plataforma completa para<br />eficiência industrial
            </h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-0 border border-gray-200">
            {solutions.map(({ icon: Icon, title, description, href, cta }, i) => (
              <div key={title} className={`p-8 border-gray-200 ${i < 3 ? "border-r" : ""} group hover:bg-green-50 transition-colors`}>
                <div className="w-10 h-10 bg-[#00B140] flex items-center justify-center mb-5 group-hover:bg-[#007A33] transition-colors">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-bold text-[#333333] text-base mb-3">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">{description}</p>
                <Link href={href} className="no-underline">
                  <span className="flex items-center gap-1.5 text-[#00B140] text-sm font-semibold group-hover:gap-2.5 transition-all">
                    {cta} <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-[#F5F5F5] py-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="mb-12">
            <p className="text-[#00B140] text-xs font-bold uppercase tracking-widest mb-2">Como funciona</p>
            <h2 className="text-3xl font-black text-[#333333]">Do diagnóstico ao financiamento em 4 etapas</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map(({ number, title, description }) => (
              <div key={number} className="relative">
                <div className="text-6xl font-black text-[#00B140]/15 leading-none mb-4 select-none">{number}</div>
                <div className="w-8 h-0.5 bg-[#00B140] mb-4" />
                <h3 className="font-bold text-[#333333] text-base mb-2">{title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-[#00B140] text-xs font-bold uppercase tracking-widest mb-2">Por que MaquinAI</p>
              <h2 className="text-3xl font-black text-[#333333] leading-tight mb-6">
                Construído para a realidade<br />industrial brasileira
              </h2>
              <p className="text-gray-500 text-sm leading-relaxed mb-8">
                MaquinAI combina análise de visão computacional de última geração com conhecimento profundo de eficiência energética industrial e regulamentações brasileiras para entregar diagnósticos precisos e acionáveis.
              </p>
              <Link href="/scan" className="no-underline">
                <button className="flex items-center gap-2 bg-[#00B140] hover:bg-[#007A33] text-white font-semibold px-7 py-3.5 text-sm transition-colors">
                  Começar agora
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {benefits.map((benefit) => (
                <div key={benefit} className="flex items-start gap-3 p-4 border border-gray-100 hover:border-[#00B140]/30 hover:bg-green-50/30 transition-colors">
                  <CheckCircle className="w-4 h-4 text-[#00B140] shrink-0 mt-0.5" />
                  <p className="text-sm text-[#333333]">{benefit}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="bg-[#007A33] py-16">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
            <div>
              <h2 className="text-2xl font-black text-white mb-2">Pronto para reduzir custos e emissões?</h2>
              <p className="text-green-200 text-sm">Análise seu primeiro equipamento gratuitamente. Sem cadastro necessário.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <Link href="/scan" className="no-underline">
                <button className="bg-white text-[#007A33] hover:bg-gray-100 font-bold px-8 py-3.5 text-sm transition-colors">
                  Analisar Equipamento
                </button>
              </Link>
              <Link href="/chat" className="no-underline">
                <button className="border border-white/40 text-white hover:bg-white/10 font-semibold px-8 py-3.5 text-sm transition-colors">
                  Falar com Especialista
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#333333] py-12">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-10">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex gap-0.5">
                  <div className="w-2 h-6 bg-[#00B140]" />
                  <div className="w-2 h-6 bg-[#007A33]" />
                </div>
                <span className="text-white font-black text-lg">MaquinAI</span>
              </div>
              <p className="text-gray-400 text-xs leading-relaxed mb-3">
                IA para Energia e Sustentabilidade — Plataforma de eficiência energética para a indústria brasileira.
              </p>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded px-2.5 py-1.5 w-fit">
                <svg width="16" height="16" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="28" height="28" fill="#3DCD58"/>
                  <text x="14" y="20" fontSize="13" fontWeight="900" fill="white" textAnchor="middle" fontFamily="Arial, sans-serif">SE</text>
                </svg>
                <span className="text-[9px] text-gray-400 font-semibold">Solução para <span className="text-white">Schneider Electric</span></span>
              </div>
            </div>
            {[
              {
                label: "Plataforma",
                links: ["Diagnóstico IA", "Acervo de Equipamentos", "Dashboard ESG", "Especialista IA"],
                hrefs: ["/scan", "/equipment", "/dashboard", "/chat"],
              },
              {
                label: "Soluções",
                links: ["Eficiência Energética", "Gestão de CO₂", "Relatório ESG", "Financiamento BNDES"],
                hrefs: ["/scan", "/dashboard", "/equipment", "/equipment"],
              },
              {
                label: "Indústrias",
                links: ["Manufatura", "Mineração", "Agronegócio", "Construção Civil"],
                hrefs: ["/", "/", "/", "/"],
              },
            ].map(({ label, links, hrefs }) => (
              <div key={label}>
                <p className="text-white text-xs font-bold uppercase tracking-widest mb-4">{label}</p>
                <ul className="space-y-2">
                  {links.map((link, i) => (
                    <li key={link}>
                      <Link href={hrefs[i]} className="text-gray-400 hover:text-[#00B140] text-xs transition-colors no-underline">
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-2">
            <p className="text-gray-500 text-xs">© 2026 MaquinAI — IA para Energia e Sustentabilidade. Todos os direitos reservados.</p>
            <p className="text-gray-600 text-xs">Desenvolvido para PMEs industriais brasileiras</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
