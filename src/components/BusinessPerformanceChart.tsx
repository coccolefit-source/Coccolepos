import React, { useMemo } from "react";
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from "recharts";
import { Venta, RegistroVenta } from "../types";
import { formatMoney } from "../utils/metrics";

export interface BusinessPerformanceChartProps {
  ventas?: (Venta | RegistroVenta | any)[];
  metaMensual?: number;
}

export const BusinessPerformanceChart = (props: BusinessPerformanceChartProps) => {
  const ventas = props.ventas || [];
  const metaMensual = props.metaMensual || 300000;

  const chartData = useMemo(() => {
    const dailySalesMap: Record<string, number> = {};
    ventas.forEach((v: any) => {
      const datePart = (v.fecha || "").split("T")[0];
      if (!datePart) return;
      const amount = Number(v.total ?? v.unidades_contadas ?? 0);
      dailySalesMap[datePart] = (dailySalesMap[datePart] || 0) + amount;
    });

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let accumulated = 0;
    const daysData = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dayStr = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const daySales = dailySalesMap[dayStr] || 0;
      accumulated += daySales;

      const targetSoFar = Math.round((metaMensual / daysInMonth) * day);

      daysData.push({
        day: String(day),
        fecha: dayStr,
        ventasDiarias: daySales,
        ventasAcumuladas: accumulated,
        objetivoProyectado: targetSoFar
      });
    }

    return daysData;
  }, [ventas, metaMensual]);

  const totalVentasMes = chartData[chartData.length - 1]?.ventasAcumuladas || 0;
  const porcentajeCumplimiento = metaMensual > 0 ? Math.round((totalVentasMes / metaMensual) * 100) : 0;
  const diasTranscurridos = new Date().getDate();
  const promedioDiario = diasTranscurridos > 0 ? Math.round(totalVentasMes / diasTranscurridos) : 0;
  const proyeccionCierre = promedioDiario * new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();

  return (
    <div className="bg-white rounded-[8px] border border-slate-200 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-3 border-b border-slate-200">
        <h3 className="text-base font-semibold text-slate-900">Rendimiento vs. meta mensual</h3>
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <span className="text-[13px] text-slate-500 block">Ventas del mes</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">{formatMoney(totalVentasMes)}</span>
          </div>
          <div>
            <span className="text-[13px] text-slate-500 block">Meta mensual</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">{formatMoney(metaMensual)}</span>
          </div>
          <div>
            <span className="text-[13px] text-slate-500 block">Cumplimiento</span>
            <span className={`text-lg font-bold tabular-nums ${porcentajeCumplimiento >= 100 ? "text-emerald-600" : "text-slate-900"}`}>
              {porcentajeCumplimiento}%
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="py-2 sm:py-0 sm:pr-5">
          <p className="text-[13px] text-slate-500">Promedio diario</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums">{formatMoney(promedioDiario)}</p>
        </div>

        <div className="py-2 sm:py-0 sm:px-5">
          <p className="text-[13px] text-slate-500">Proyección estimada</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums">{formatMoney(proyeccionCierre)}</p>
        </div>

        <div className="py-2 sm:py-0 sm:pl-5">
          <p className="text-[13px] text-slate-500">Restante para meta</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums">{formatMoney(Math.max(0, metaMensual - totalVentasMes))}</p>
        </div>
      </div>

      <div className="h-80 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} />
            <YAxis stroke="#64748b" fontSize={12} tickLine={false} tickFormatter={(val) => "$" + (val >= 1000 ? Math.round(val / 1000) + "k" : val)} />
            <Tooltip
              contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgb(0 0 0 / 0.08)" }}
              formatter={(value, name) => [formatMoney(Number(value)), name === "ventasDiarias" ? "Ventas diarias" : name === "ventasAcumuladas" ? "Ventas acumuladas" : "Objetivo"]}
              labelFormatter={(label) => "Día " + label + " del mes"}
            />
            <Legend wrapperStyle={{ paddingTop: "10px" }} />
            <Bar dataKey="ventasDiarias" name="Ventas diarias" fill="#cbd5e1" radius={[4, 4, 0, 0]} maxBarSize={20} label={{ position: "top", fill: "#1e293b", fontSize: 10, fontWeight: "600", formatter: (val) => (Number(val) > 0 ? formatMoney(Number(val)) : "") }} />
            <Line type="monotone" dataKey="ventasAcumuladas" name="Ventas acumuladas" stroke="#4B9CD3" strokeWidth={2.5} dot={false} />
            <Line type="monotone" dataKey="objetivoProyectado" name="Objetivo" stroke="#94a3b8" strokeWidth={2} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};