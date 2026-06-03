"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#06b6d4", "#10b981", "#ef4444", "#6366f1"];

interface ChartsProps {
  orderStatusData: { name: string; value: number }[];
  stockLevelData: { name: string; stock: number; unit: string }[];
}

export default function DashboardCharts({ orderStatusData, stockLevelData }: ChartsProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[300px]">
        <div className="h-80 bg-slate-900/30 rounded-2xl border border-slate-800 animate-pulse flex items-center justify-center text-slate-500 text-sm">
          Loading charts...
        </div>
        <div className="h-80 bg-slate-900/30 rounded-2xl border border-slate-800 animate-pulse flex items-center justify-center text-slate-500 text-sm">
          Loading charts...
        </div>
      </div>
    );
  }

  // Filter out zero categories to keep the pie clean
  const activePieData = orderStatusData.filter((d) => d.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Stock Level Bar Chart */}
      <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 space-y-4">
        <h3 className="text-base font-semibold text-slate-200">Inventory Stock Levels (Base Units)</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={stockLevelData}
              margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
            >
              <XAxis 
                dataKey="name" 
                stroke="#64748b" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
              />
              <YAxis 
                stroke="#64748b" 
                fontSize={12} 
                tickLine={false} 
                axisLine={false} 
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "12px",
                  color: "#f1f5f9",
                }}
                formatter={(value: any, name: any, props: any) => [
                  `${value.toLocaleString()} ${props.payload.unit}`,
                  "Stock Available",
                ]}
              />
              <Bar dataKey="stock" fill="url(#barGradient)" radius={[6, 6, 0, 0]}>
                {stockLevelData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={index % 2 === 0 ? "#06b6d4" : "#6366f1"} />
                ))}
              </Bar>
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.2} />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Order Status Distribution Pie Chart */}
      <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-2xl border border-slate-800/80 space-y-4 flex flex-col justify-between">
        <h3 className="text-base font-semibold text-slate-200">Order Status Distribution</h3>
        <div className="h-72 w-full flex items-center justify-center">
          {activePieData.length === 0 ? (
            <div className="text-slate-500 text-sm py-20">No order data available yet.</div>
          ) : (
            <div className="relative w-full h-full flex flex-col md:flex-row items-center justify-around">
              <div className="h-56 w-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {activePieData.map((entry, index) => {
                        const originalIndex = orderStatusData.findIndex((o) => o.name === entry.name);
                        return (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={COLORS[originalIndex % COLORS.length]} 
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f1f5f9",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="flex flex-col gap-2.5">
                {orderStatusData.map((item, index) => (
                  <div key={item.name} className="flex items-center gap-3">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-sm text-slate-300 font-medium w-24">
                      {item.name}
                    </span>
                    <span className="text-sm text-slate-400 font-bold bg-slate-950/60 px-2 py-0.5 rounded border border-slate-850">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
