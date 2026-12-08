"use client";

import { useEffect, useRef, useState } from "react";

// Coordinate space for the eye artwork itself — independent of on-screen
// render size, which is controlled by the `width` prop below.
const VIEW_W = 680;
const VIEW_H = 260;
const CENTER_X = VIEW_W / 2;
const CENTER_Y = VIEW_H / 2;
const MAX_OFFSET = 16;
const DISTANCE_DIVISOR = 8;

const INK = "#1E2761";
const PAPER = "#F7F4EC";

export default function InteractiveEyeLogo({
  width = 145,
  className,
}: {
  width?: number;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      const svg = svgRef.current;
      if (!svg) return;

      const rect = svg.getBoundingClientRect();
      const scaleX = VIEW_W / rect.width;
      const scaleY = VIEW_H / rect.height;

      const eyeCenterScreenX = rect.left + rect.width / 2;
      const eyeCenterScreenY = rect.top + rect.height / 2;

      const dxView = (e.clientX - eyeCenterScreenX) * scaleX;
      const dyView = (e.clientY - eyeCenterScreenY) * scaleY;

      const angle = Math.atan2(dyView, dxView);
      const distance = Math.min(Math.hypot(dxView, dyView) / DISTANCE_DIVISOR, MAX_OFFSET);

      setOffset({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
    }

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const height = width * (VIEW_H / VIEW_W);

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle cx={CENTER_X} cy={CENTER_Y} r={95} stroke={INK} strokeWidth={5} fill="none" />
      <path
        d={`M${CENTER_X},60 C${CENTER_X - 40},100 ${CENTER_X - 40},160 ${CENTER_X},200 C${
          CENTER_X + 40
        },160 ${CENTER_X + 40},100 ${CENTER_X},60 Z`}
        fill="none"
        stroke={INK}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <g style={{ transition: "transform 80ms ease-out" }} transform={`translate(${offset.x} ${offset.y})`}>
        <circle cx={CENTER_X} cy={CENTER_Y} r={28} fill={INK} />
        <circle cx={CENTER_X + 8} cy={CENTER_Y - 8} r={7} fill={PAPER} />
      </g>
    </svg>
  );
}
