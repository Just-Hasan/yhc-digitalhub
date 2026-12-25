"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

export interface NilaiWheelSegment {
  urutan: number;
  kodeNomor: string;
  nama: string;
  barisLabel: string[];
  warnaStart: string;
  warnaEnd: string;
}

export interface NilaiYhcWheelProps {
  items: NilaiWheelSegment[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

const CX = 190;
const CY = 190;
const OUTER_R = 162;
const INNER_R = 76;
const GAP_DEG = 3.2;

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function polar(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = degToRad(angleDeg);
  return {
    x: Number((cx + radius * Math.cos(rad)).toFixed(2)),
    y: Number((cy + radius * Math.sin(rad)).toFixed(2)),
  };
}

function buildDonutSlicePath(
  startDeg: number,
  endDeg: number,
  innerR: number,
  outerR: number,
): string {
  const p1 = polar(CX, CY, outerR, startDeg);
  const p2 = polar(CX, CY, outerR, endDeg);
  const p3 = polar(CX, CY, innerR, endDeg);
  const p4 = polar(CX, CY, innerR, startDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Molecule: Roda 7 segmen interaktif "7 Nilai Yayasan Hasnur Centre"
 * yang dianimasikan menggunakan GSAP (stagger entrance, active radial pop-out,
 * orbit emas berputar lembut, dan transisi hover/klik yang responsif).
 */
export function NilaiYhcWheel({
  items,
  activeIndex,
  onSelect,
}: NilaiYhcWheelProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const sliceRefs = useRef<Array<SVGGElement | null>>([]);
  const centerRef = useRef<SVGGElement | null>(null);
  const orbitRef = useRef<SVGCircleElement | null>(null);
  const hasMountedRef = useRef(false);

  const count = items.length;
  const sliceSpan = 360 / count;

  // 1. Entrance stagger animation + ambient rotating gold orbit (runs once on mount)
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const slices = sliceRefs.current.filter(
        (el): el is SVGGElement => el !== null,
      );

      if (reduceMotion) {
        gsap.set(slices, { opacity: 1, scale: 1 });
        if (centerRef.current) gsap.set(centerRef.current, { opacity: 1, scale: 1 });
        hasMountedRef.current = true;
        return;
      }

      gsap.fromTo(
        slices,
        {
          opacity: 0,
          scale: 0.72,
          svgOrigin: `${CX} ${CY}`,
        },
        {
          opacity: 0.9,
          scale: 1,
          duration: 0.65,
          stagger: 0.065,
          ease: "back.out(1.65)",
          onComplete: () => {
            hasMountedRef.current = true;
          },
        },
      );

      if (centerRef.current) {
        gsap.fromTo(
          centerRef.current,
          { opacity: 0, scale: 0.55, svgOrigin: `${CX} ${CY}` },
          {
            opacity: 1,
            scale: 1,
            duration: 0.75,
            delay: 0.25,
            ease: "elastic.out(1, 0.65)",
          },
        );
      }

      if (orbitRef.current) {
        gsap.to(orbitRef.current, {
          rotation: 360,
          duration: 46,
          repeat: -1,
          ease: "none",
          svgOrigin: `${CX} ${CY}`,
        });
      }
    }, svgEl);

    return () => ctx.revert();
  }, []);

  // 2. Active slice radial pop-out + center micro-pulse on every activeIndex change
  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    items.forEach((_, idx) => {
      const el = sliceRefs.current[idx];
      if (!el) return;

      const midDeg = -90 + idx * sliceSpan + sliceSpan / 2;
      const isActive = idx === activeIndex;
      const offset = isActive ? 11 : 0;
      const rad = degToRad(midDeg);
      const dx = Math.cos(rad) * offset;
      const dy = Math.sin(rad) * offset;

      if (reduceMotion) {
        gsap.set(el, {
          x: dx,
          y: dy,
          scale: isActive ? 1.03 : 1,
          opacity: isActive ? 1 : 0.82,
          svgOrigin: `${CX} ${CY}`,
        });
        return;
      }

      gsap.to(el, {
        x: dx,
        y: dy,
        scale: isActive ? 1.035 : 1,
        opacity: isActive ? 1 : 0.84,
        duration: isActive ? 0.52 : 0.36,
        ease: isActive ? "back.out(2.1)" : "power2.out",
        overwrite: "auto",
        svgOrigin: `${CX} ${CY}`,
      });
    });

    if (!reduceMotion && hasMountedRef.current && centerRef.current) {
      gsap.fromTo(
        centerRef.current,
        { scale: 1, svgOrigin: `${CX} ${CY}` },
        {
          scale: 1.045,
          duration: 0.18,
          yoyo: true,
          repeat: 1,
          ease: "power2.out",
          overwrite: "auto",
        },
      );
    }
  }, [activeIndex, items, sliceSpan]);

  return (
    <div className="relative mx-auto flex size-[250px] shrink-0 items-center justify-center sm:size-[276px]">
      <svg
        ref={svgRef}
        viewBox="0 0 380 380"
        className="size-full overflow-visible drop-shadow-[0_12px_28px_rgba(7,19,38,0.35)]"
        role="img"
        aria-label="Diagram interaktif 7 Nilai Yayasan Hasnur Centre"
      >
        <defs>
          {items.map((item, idx) => (
            <linearGradient
              key={item.urutan}
              id={`yhc-slice-grad-${idx}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor={item.warnaStart} />
              <stop offset="100%" stopColor={item.warnaEnd} />
            </linearGradient>
          ))}
          <filter
            id="yhc-active-glow"
            x="-25%"
            y="-25%"
            width="150%"
            height="150%"
          >
            <feDropShadow
              dx="0"
              dy="4"
              stdDeviation="6"
              floodColor="#38bdf8"
              floodOpacity="0.45"
            />
          </filter>
        </defs>

        {/* Orbit emas putus-putus berputar halus di luar roda */}
        <circle
          ref={orbitRef}
          cx={CX}
          cy={CY}
          r={OUTER_R + 12}
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.35"
          strokeWidth="1.5"
          strokeDasharray="6 8"
        />

        {/* Lapisan dasar cincin navy gelap & aksen emas antar segmen */}
        <circle
          cx={CX}
          cy={CY}
          r={INNER_R + 6}
          fill="#0b1f44"
          stroke="#1e3a6e"
          strokeWidth="1.5"
        />
        {items.map((item, idx) => {
          const dividerDeg = -90 + idx * sliceSpan;
          const pInner = polar(CX, CY, INNER_R + 2, dividerDeg);
          const pOuter = polar(CX, CY, OUTER_R - 14, dividerDeg);
          const pGoldStart = polar(CX, CY, OUTER_R - 28, dividerDeg);
          return (
            <g key={`div-${item.urutan}`} aria-hidden="true">
              <line
                x1={pInner.x}
                y1={pInner.y}
                x2={pOuter.x}
                y2={pOuter.y}
                stroke="#0b1f44"
                strokeWidth="4.5"
              />
              <line
                x1={pGoldStart.x}
                y1={pGoldStart.y}
                x2={pOuter.x}
                y2={pOuter.y}
                stroke="#facc15"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* 7 Segmen Roda Nilai YHC */}
        {items.map((item, idx) => {
          const startDeg = -90 + idx * sliceSpan + GAP_DEG / 2;
          const endDeg = -90 + (idx + 1) * sliceSpan - GAP_DEG / 2;
          const midDeg = (startDeg + endDeg) / 2;
          const path = buildDonutSlicePath(startDeg, endDeg, INNER_R, OUTER_R);

          const labelPos = polar(CX, CY, (INNER_R + OUTER_R) / 2 - 2, midDeg);
          const numPos = polar(CX, CY, OUTER_R - 16, startDeg + 9);
          const isActive = idx === activeIndex;

          return (
            <g
              key={item.urutan}
              ref={(el) => {
                sliceRefs.current[idx] = el;
              }}
              role="button"
              tabIndex={0}
              aria-label={`Nilai ${item.urutan}: ${item.nama}`}
              aria-pressed={isActive}
              onClick={() => onSelect(idx)}
              onMouseEnter={() => onSelect(idx)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(idx);
                }
              }}
              filter={isActive ? "url(#yhc-active-glow)" : undefined}
              className="cursor-pointer outline-none focus-visible:opacity-100"
            >
              <path
                d={path}
                fill={`url(#yhc-slice-grad-${idx})`}
                stroke={isActive ? "#fde047" : "rgba(255,255,255,0.22)"}
                strokeWidth={isActive ? 2.2 : 1}
              />

              {/* Nomor urut 01–07 */}
              <text
                x={numPos.x}
                y={numPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fillOpacity={isActive ? 0.95 : 0.72}
                fontSize="10"
                fontWeight="700"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
                className="pointer-events-none select-none"
              >
                {item.kodeNomor}
              </text>

              {/* Nama nilai (1 atau 2 baris agar rapi di dalam segmen) */}
              <text
                x={labelPos.x}
                y={
                  item.barisLabel.length > 1
                    ? labelPos.y - 6
                    : labelPos.y
                }
                textAnchor="middle"
                dominantBaseline="central"
                fill="#ffffff"
                fontSize={item.barisLabel.length > 1 ? "11.5" : "13"}
                fontWeight="700"
                className="pointer-events-none select-none"
              >
                {item.barisLabel.map((line, lineIdx) => (
                  <tspan
                    key={lineIdx}
                    x={labelPos.x}
                    dy={lineIdx === 0 ? 0 : 14}
                  >
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}

        {/* Medali Tengah "7 Nilai HASNUR CENTRE" */}
        <g ref={centerRef} className="pointer-events-none select-none">
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 6}
            fill="#0b1f44"
          />
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R - 13}
            fill="#ffffff"
            stroke="#e2e8f0"
            strokeWidth="1.5"
          />
          <text
            x={CX}
            y={CY - 20}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#d97706"
            fontSize="15.5"
            fontWeight="800"
          >
            7 Nilai
          </text>
          <text
            x={CX}
            y={CY + 2}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#11284b"
            fontSize="14.5"
            fontWeight="800"
            letterSpacing="0.02em"
          >
            HASNUR
          </text>
          <text
            x={CX}
            y={CY + 20}
            textAnchor="middle"
            dominantBaseline="central"
            fill="#11284b"
            fontSize="14.5"
            fontWeight="800"
            letterSpacing="0.02em"
          >
            CENTRE
          </text>
        </g>
      </svg>
    </div>
  );
}
