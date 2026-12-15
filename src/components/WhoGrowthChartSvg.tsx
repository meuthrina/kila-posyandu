"use client";

import { useMemo } from "react";
import {
  WHO_BBTB_REF,
  WHO_BBU_BOYS,
  WHO_BBU_GIRLS,
  WHO_TBU_BOYS,
  WHO_TBU_GIRLS,
  type WhoInterpolatedRef,
} from "@/lib/whoCalculator";
import type { ChildRecord, ChildVisitRecord } from "@/data/mockKila";

export type WhoChartTab = "BB/U" | "TB/U" | "BB/TB";

interface WhoGrowthChartSvgProps {
  child: ChildRecord;
  tab: WhoChartTab;
  selectedVisitId: string;
  onSelectVisit: (visitId: string) => void;
}

export default function WhoGrowthChartSvg({
  child,
  tab,
  selectedVisitId,
  onSelectVisit,
}: WhoGrowthChartSvgProps) {
  const isBoy = child.gender === "Laki-laki";

  const config = useMemo(() => {
    if (tab === "BB/U") {
      return {
        rows: (isBoy ? WHO_BBU_BOYS : WHO_BBU_GIRLS).map((r) => ({
          x: r.m,
          ...r,
        })),
        xMin: 0,
        xMax: 24,
        xTicks: [0, 6, 12, 18, 24],
        yMin: 2,
        yMax: 18,
        yTicks: [2, 6, 10, 14, 18],
        yLabel: "Berat badan (kg)",
        xLabel: "Umur (bulan)",
        getPoint: (v: ChildVisitRecord) => ({ x: v.ageMonths, y: v.bb }),
      };
    }
    if (tab === "TB/U") {
      return {
        rows: (isBoy ? WHO_TBU_BOYS : WHO_TBU_GIRLS).map((r) => ({
          x: r.m,
          ...r,
        })),
        xMin: 0,
        xMax: 24,
        xTicks: [0, 6, 12, 18, 24],
        yMin: 40,
        yMax: 100,
        yTicks: [40, 55, 70, 85, 100],
        yLabel: "Tinggi badan (cm)",
        xLabel: "Umur (bulan)",
        getPoint: (v: ChildVisitRecord) => ({ x: v.ageMonths, y: v.tb }),
      };
    }
    return {
      rows: WHO_BBTB_REF.map((r) => ({
        x: r.h,
        ...r,
      })),
      xMin: 65,
      xMax: 95,
      xTicks: [65, 75, 85, 95],
      yMin: 5,
      yMax: 19,
      yTicks: [5, 9, 13, 17],
      yLabel: "Berat badan (kg)",
      xLabel: "Tinggi badan (cm)",
      getPoint: (v: ChildVisitRecord) => ({ x: v.tb, y: v.bb }),
    };
  }, [tab, isBoy]);

  const W = 620;
  const H = 285;
  const pad = { top: 20, right: 20, bottom: 38, left: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const toX = (val: number) =>
    pad.left + ((val - config.xMin) / (config.xMax - config.xMin)) * plotW;
  const toY = (val: number) =>
    pad.top + plotH - ((val - config.yMin) / (config.yMax - config.yMin)) * plotH;

  const buildPath = (field: keyof WhoInterpolatedRef) =>
    config.rows
      .map(
        (row, idx) =>
          `${idx === 0 ? "M" : "L"} ${toX(row.x).toFixed(1)} ${toY(row[field]).toFixed(1)}`
      )
      .join(" ");

  const sortedVisits = [...child.visits].sort((a, b) => a.ageMonths - b.ageMonths);
  const childPath = sortedVisits
    .map((v, idx) => {
      const pt = config.getPoint(v);
      return `${idx === 0 ? "M" : "L"} ${toX(pt.x).toFixed(1)} ${toY(pt.y).toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="w-full">
      <p className="text-xs font-semibold text-[#6B535E] mb-2">{config.yLabel}</p>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto min-w-[340px]"
          role="img"
          aria-label={`Kurva pertumbuhan WHO ${tab} untuk ${child.maskedName}`}
        >
          {config.yTicks.map((yt) => {
            const y = toY(yt);
            return (
              <g key={`y-${yt}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={W - pad.right}
                  y2={y}
                  stroke="#E5D2DA"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#6B535E"
                >
                  {yt}
                </text>
              </g>
            );
          })}

          {config.xTicks.map((xt) => {
            const x = toX(xt);
            return (
              <g key={`x-${xt}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={H - pad.bottom}
                  stroke="#EFE1E7"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={H - pad.bottom + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#6B535E"
                >
                  {xt}
                </text>
              </g>
            );
          })}

          <text
            x={pad.left + plotW / 2}
            y={H - 4}
            textAnchor="middle"
            fontSize="11"
            fill="#543D48"
          >
            {config.xLabel}
          </text>

          <path
            d={buildPath("sd3p")}
            fill="none"
            stroke="#A8244B"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.7"
          />
          <path
            d={buildPath("sd2p")}
            fill="none"
            stroke="#C77600"
            strokeWidth="1.5"
            opacity="0.8"
          />
          <path
            d={buildPath("med")}
            fill="none"
            stroke="#146E4B"
            strokeWidth="2"
            opacity="0.9"
          />
          <path
            d={buildPath("sd2n")}
            fill="none"
            stroke="#C77600"
            strokeWidth="1.5"
            opacity="0.8"
          />
          <path
            d={buildPath("sd3n")}
            fill="none"
            stroke="#A8244B"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.7"
          />

          {sortedVisits.length > 1 && (
            <path
              d={childPath}
              fill="none"
              stroke="#B53D65"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {sortedVisits.map((v) => {
            const pt = config.getPoint(v);
            const cx = toX(pt.x);
            const cy = toY(pt.y);
            const isSelected = v.id === selectedVisitId;
            return (
              <g
                key={v.id}
                className="cursor-pointer"
                onClick={() => onSelectVisit(v.id)}
                role="button"
                tabIndex={0}
                aria-label={`Pengukuran tanggal ${v.date}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectVisit(v.id);
                  }
                }}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 11 : 7}
                  fill="#B53D65"
                  opacity={isSelected ? 0.22 : 0}
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={isSelected ? 6 : 4.5}
                  fill={isSelected ? "#B53D65" : "#24151C"}
                  stroke="#F9F0F3"
                  strokeWidth="2.2"
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
