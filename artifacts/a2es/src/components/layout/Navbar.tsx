import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, X, Activity, BarChart2, Cpu, Factory } from "lucide-react";
import seLogo from "/schneider-electric.png";

const coreLinks = [
  { href: "/scan",      label: "Diagnóstico IA", icon: Cpu },
  { href: "/equipment", label: "Acervo",          icon: Factory },
  { href: "/emissions", label: "Monitoramento",   icon: Activity },
];

const toolLinks = [
  { href: "/dashboard", label: "Dashboard ESG", icon: BarChart2 },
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

          {/* Logo MaquinAI */}
          <Link href="/" className="flex items-center gap-2.5 no-underline shrink-0 group">
            <div className="relative w-9 h-9 flex items-center justify-center bg-[#00B140] rounded-lg shadow-md shadow-green-200 group-hover:bg-[#007A33] transition-colors">
              <div className="flex flex-col gap-0.5">
                <div className="flex gap-0.5">
                  <div className="w-1.5 h-1.5 bg-white rounded-sm" />
                  <div className="w-1.5 h-1.5 bg-white/60 rounded-sm" />
                </div>
                <div className="flex gap-0.5">
                  <div className="w-1.5 h-1.5 bg-white/60 rounded-sm" />
                  <div className="w-1.5 h-1.5 bg-white rounded-sm" />
                </div>
              </div>
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-[17px] font-black text-[#1A1A1A] tracking-tight">MaquinAI</span>
              <span className="text-[9px] text-[#007A33] font-bold tracking-widest uppercase">IA · Energia · Sustentabilidade</span>
            </div>
          </Link>

          {/* Logo Schneider Electric */}
          <div className="hidden md:flex items-center gap-2 border border-gray-200 rounded-md px-3 py-1.5 shrink-0 bg-white">
            <img src={seLogo} alt="Schneider Electric" className="h-5 w-auto object-contain" />
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center flex-1">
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

            <span className="w-px h-5 bg-gray-200 mx-3 shrink-0" />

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
              <button className="bg-[#00B140] hover:bg-[#007A33] text-white text-sm font-bold px-5 py-2 rounded-md transition-colors shadow-sm">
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
              <button className="w-full bg-[#00B140] text-white text-sm font-bold py-3 rounded-md">
                Analisar Máquina
              </button>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
