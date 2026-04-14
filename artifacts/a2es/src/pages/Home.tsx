import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Factory, Zap, ShieldCheck } from "lucide-react";

export default function Home() {
  return (
    <div className="flex-1 flex flex-col">
      {/* Hero Section */}
      <section className="bg-primary text-primary-foreground py-24 px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent" />
        <div className="max-w-5xl mx-auto relative z-10">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
            Transformando Máquinas Legadas em Ativos Inteligentes
          </h1>
          <p className="text-xl md:text-2xl text-primary-foreground/90 max-w-3xl mb-12">
            A²ES é a espinha dorsal digital para a sustentabilidade industrial. 
            Identifique ineficiências, priorize retrofits e cumpra metas ESG com inteligência artificial.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/scan">
              <Button size="lg" className="bg-white text-primary hover:bg-gray-100 font-semibold h-14 px-8 text-lg w-full sm:w-auto">
                Escanear Máquina
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/equipment">
              <Button size="lg" variant="outline" className="border-white text-primary-foreground hover:bg-white/10 font-semibold h-14 px-8 text-lg w-full sm:w-auto bg-transparent">
                Ver Acervo
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="lg" variant="outline" className="border-white text-primary-foreground hover:bg-white/10 font-semibold h-14 px-8 text-lg w-full sm:w-auto bg-transparent">
                Dashboard ESG
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-background">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-3 gap-12">
            <div className="space-y-4">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                <Factory className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Análise Inteligente</h3>
              <p className="text-muted-foreground leading-relaxed">
                Utilize IA para escanear placas de identificação e características de operação, detectando padrões de desgaste e ineficiência.
              </p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Eficiência Energética</h3>
              <p className="text-muted-foreground leading-relaxed">
                Recomendações precisas de retrofit, como instalação de inversores de frequência e motores de alta eficiência, com ROI estimado.
              </p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-foreground">Conformidade ESG</h3>
              <p className="text-muted-foreground leading-relaxed">
                Gere relatórios detalhados de redução de pegada de carbono prontos para linhas de crédito sustentáveis (BNDES).
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}