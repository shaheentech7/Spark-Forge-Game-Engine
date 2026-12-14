import React from "react";
import { CharacterCostume } from "../types/game";

interface CharacterThumbnailProps {
  costume?: CharacterCostume;
  name: string;
  color?: string;
  size?: number;
  className?: string;
}

export function svgMarkupToDataUrl(svgMarkup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

export const CharacterThumbnail: React.FC<CharacterThumbnailProps> = ({
  costume,
  name,
  color = "#38bdf8",
  size = 48,
  className = "",
}) => {
  const src =
    costume?.kind === "image" && costume.dataUrl
      ? costume.dataUrl
      : costume?.svgMarkup
        ? svgMarkupToDataUrl(costume.svgMarkup)
        : null;

  return (
    <div
      className={`rounded-lg flex items-center justify-center overflow-hidden shrink-0 border border-slate-700/70 bg-slate-900/70 ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          draggable={false}
          className="w-full h-full object-contain select-none p-0.5"
        />
      ) : (
        <span
          className="w-3/5 h-3/5 rounded-md"
          style={{ backgroundColor: color }}
        />
      )}
    </div>
  );
};
