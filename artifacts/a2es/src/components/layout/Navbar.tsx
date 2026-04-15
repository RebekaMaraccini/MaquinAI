import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, X, Activity, BarChart2, Cpu, Factory, MessageSquare } from "lucide-react";

const coreLinks = [
  { href: "/scan",      label: "Diagnóstico IA",   icon: Cpu },
  { href: "/equipment", label: "Acervo",            icon: Factory },
  { href: "/emissions", label: "Monitoramento",     icon: Activity },
];

const toolLinks = [
  { href: "/dashboard", label: "Dashboard ESG",    icon: BarChart2 },
  { href: "/chat",      label: "Consultor IA",      icon: MessageSquare },
];

export function Navbar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    location === href || (href !== "/" && location.startsWith(href));

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center h-16 gap-6">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 no-underline shrink-0">
            <div className="flex items-center gap-0.5">
              <div className="w-3 h-8 bg-[#00B140]" />
              <div className="w-3 h-8 bg-[#007A33]" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-lg font-black text-[#333333] tracking-tight">MaquinAI</span>
              <span className="text-[9px] text-[#007A33] font-semibold tracking-widest uppercase">IA para Energia e Sustentabilidade</span>
            </div>
          </Link>

          {/* Selo Schneider Electric */}
          <div className="hidden md:flex items-center gap-1.5 border border-gray-200 rounded px-2.5 py-1 shrink-0">
            <svg width="18" height="18" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="28" height="28" fill="#3DCD58"/>
              <text x="14" y="20" fontSize="13" fontWeight="900" fill="white" textAnchor="middle" fontFamily="Arial, sans-serif">SE</text>
            </svg>
            <div className="flex flex-col leading-none">
              <span className="text-[8px] text-gray-400 uppercase tracking-widest font-semibold">Solução para</span>
              <span className="text-[10px] font-black text-gray-700 tracking-tight">Schneider Electric</span>
            </div>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center flex-1">
            {/* Fluxo principal */}
            <div className="flex items-center">
              {coreLinks.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={`px-3.5 py-2 text-sm font-medium transition-colors no-underline border-b-2 ${
                    isActive(href)
                      ? "border-[#00B140] text-[#00B140]"
                      : "border-transparent text-gray-600 hover:text-[#00B140] hover:border-gray-200"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>

            {/* Separador */}
            <span className="w-px h-5 bg-gray-200 mx-3 shrink-0" />

            {/* Ferramentas */}
            <div className="flex items-center">
              {toolLinks.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium transition-colors no-underline border-b-2 ${
                    isActive(href)
                      ? "border-[#00B140] text-[#00B140]"
                      : "border-transparent text-gray-500 hover:text-[#00B140] hover:border-gray-200"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center ml-auto shrink-0">
            <Link href="/scan" className="no-underline">
              <button className="bg-[#00B140] hover:bg-[#007A33] text-white text-sm font-semibold px-5 py-2 transition-colors">
                Analisar Máquina
              </button>
            </Link>
          </div>

          {/* Mobile toggle */}
          <button
            className="md:hidden ml-auto p-2 text-gray-600"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-200 bg-white">
          <div className="px-4 py-2">
            <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest px-2 py-1.5">Plataforma</p>
            {coreLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg no-underline mb-0.5 ${
                  isActive(href)
                    ? "bg-green-50 text-[#00B140]"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </Link>
            ))}
            <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest px-2 py-1.5 mt-2">Ferramentas</p>
            {toolLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg no-underline mb-0.5 ${
                  isActive(href)
                    ? "bg-green-50 text-[#00B140]"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </Link>
            ))}
          </div>
          <div className="px-4 py-3 border-t border-gray-100">
            <Link href="/scan" onClick={() => setMobileOpen(false)}>
              <button className="w-full bg-[#00B140] text-white text-sm font-semibold py-3">
                Analisar Máquina
              </button>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
