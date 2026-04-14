import { useState } from "react";
import { useLocation } from "wouter";
import { useListEquipment } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Search, MapPin, Zap, Leaf, Wrench, Factory } from "lucide-react";
import type { Equipment } from "@workspace/api-client-react";

function EfficiencyBadge({ level }: { level?: string | null }) {
  if (!level) return <span className="text-xs text-gray-400 px-2 py-1 bg-gray-100 rounded-full">Não analisado</span>;
  const map = {
    inefficient: { label: "Ineficiente", className: "efficiency-badge-inefficient" },
    average: { label: "Efic. Média", className: "efficiency-badge-average" },
    optimized: { label: "Otimizado", className: "efficiency-badge-optimized" },
  };
  const b = map[level as keyof typeof map];
  if (!b) return null;
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${b.className}`}>{b.label}</span>;
}

function RetrofitBadge({ status }: { status?: string | null }) {
  if (!status || status === "not_needed") return null;
  const map = {
    pending: { label: "Retrofit Pendente", className: "bg-amber-50 text-amber-700 border-amber-200" },
    in_progress: { label: "Em Andamento", className: "bg-blue-50 text-blue-700 border-blue-200" },
    completed: { label: "Concluído", className: "bg-green-50 text-green-700 border-green-200" },
  };
  const b = map[status as keyof typeof map];
  if (!b) return null;
  return <span className={`inline-flex items-center px-2 py-0.5 rounded border text-xs font-medium ${b.className}`}>{b.label}</span>;
}

function EquipmentCard({ eq }: { eq: Equipment }) {
  const [, navigate] = useLocation();
  return (
    <div
      onClick={() => navigate(`/equipment/${eq.id}`)}
      className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300 transition-all cursor-pointer overflow-hidden group"
    >
      <div className="h-36 bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center relative">
        {eq.imageUrl ? (
          <img src={eq.imageUrl} alt={eq.name} className="w-full h-full object-cover" />
        ) : (
          <Factory className="w-12 h-12 text-gray-200 group-hover:text-gray-300 transition-colors" />
        )}
        <div className="absolute top-2 right-2">
          <EfficiencyBadge level={eq.efficiencyLevel} />
        </div>
      </div>

      <div className="p-4 space-y-2">
        <div>
          <h3 className="font-semibold text-[#333333] text-sm leading-tight">{eq.name}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{eq.brand} · {eq.model}</p>
        </div>

        {(eq.sector || eq.location) && (
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <MapPin className="w-3 h-3" />
            <span>{[eq.sector, eq.location].filter(Boolean).join(" — ")}</span>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          {eq.estimatedConsumptionMonthlyKwh && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Zap className="w-3 h-3 text-amber-500" />
              {eq.estimatedConsumptionMonthlyKwh.toLocaleString("pt-BR", { maximumFractionDigits: 0 })} kWh/mês
            </div>
          )}
          {eq.estimatedCo2MonthlyKg && (
            <div className="flex items-center gap-1 text-xs text-gray-500">
              <Leaf className="w-3 h-3 text-green-500" />
              {eq.estimatedCo2MonthlyKg.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} kg CO₂
            </div>
          )}
        </div>

        <RetrofitBadge status={eq.retrofitStatus} />
      </div>
    </div>
  );
}

export default function EquipmentList() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [efficiency, setEfficiency] = useState("all");

  const { data: equipment, isLoading } = useListEquipment({
    search: search || undefined,
    efficiency: efficiency !== "all" ? efficiency as "inefficient" | "average" | "optimized" : undefined,
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 md:px-6 py-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#333333]">Acervo de Equipamentos</h1>
          <p className="text-gray-500 mt-1 text-sm">Inventário inteligente dos ativos industriais</p>
        </div>
        <Button onClick={() => navigate("/scan")} className="bg-[#00B140] hover:bg-[#007A33] text-white gap-2">
          <Plus className="w-4 h-4" /> Adicionar Equipamento
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar equipamento..."
            className="pl-9 text-sm"
          />
        </div>
        <Select value={efficiency} onValueChange={setEfficiency}>
          <SelectTrigger className="w-48 text-sm">
            <SelectValue placeholder="Filtrar por eficiência" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="inefficient">Ineficiente</SelectItem>
            <SelectItem value="average">Eficiência Média</SelectItem>
            <SelectItem value="optimized">Otimizado</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
        </div>
      ) : !equipment?.length ? (
        <div className="flex flex-col items-center gap-4 py-20 text-gray-400">
          <Factory className="w-16 h-16" />
          <div className="text-center">
            <p className="font-medium text-gray-500">Nenhum equipamento cadastrado</p>
            <p className="text-sm mt-1">Escaneie sua primeira máquina para começar</p>
          </div>
          <Button onClick={() => navigate("/scan")} className="bg-[#00B140] hover:bg-[#007A33] text-white mt-2">
            Escanear Máquina
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-400">{equipment.length} equipamento{equipment.length !== 1 ? "s" : ""} encontrado{equipment.length !== 1 ? "s" : ""}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {equipment.map((eq) => <EquipmentCard key={eq.id} eq={eq} />)}
          </div>
        </>
      )}
    </div>
  );
}
