import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, X, ChevronDown } from "lucide-react";

const navLinks = [
  { href: "/scan", label: "Diagnóstico IA" },
  { href: "/equipment", label: "Acervo" },
  { href: "/emissions", label: "Emissoes ao Vivo" },
  { href: "/dashboard", label: "Dashboard ESG" },
  { href: "/chat", label: "Especialista IA" },
];

export function Navbar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center h-16 gap-8">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 no-underline shrink-0">
            <div className="flex items-center gap-0.5">
              <div className="w-3 h-8 bg-[#00B140]" />
              <div className="w-3 h-8 bg-[#007A33]" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-lg font-black text-[#333333] tracking-tight">A²ES</span>
              <span className="text-[9px] text-[#007A33] font-semibold tracking-widest uppercase">AI Energy & Sustainability</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1 flex-1">
            {navLinks.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={`px-4 py-2 text-sm font-medium transition-colors no-underline border-b-2 ${
                  location === href || location.startsWith(href)
                    ? "border-[#00B140] text-[#00B140]"
                    : "border-transparent text-[#333333] hover:text-[#00B140] hover:border-gray-200"
                }`}
              >
                {label}
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3 ml-auto">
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
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setMobileOpen(false)}
              className={`block px-6 py-3 text-sm font-medium border-l-4 no-underline ${
                location === href
                  ? "border-[#00B140] text-[#00B140] bg-green-50"
                  : "border-transparent text-[#333333]"
              }`}
            >
              {label}
            </Link>
          ))}
          <div className="px-6 py-4">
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
