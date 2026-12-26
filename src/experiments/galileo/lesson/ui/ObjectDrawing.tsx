/** Small drawings of the six objects for the story, lit from the upper left like the scene. Decoration: the name stands beside them. */
import type { ReactNode } from 'react';
import type { ObjectId } from '../../types';

/** Light and shade that turn a coloured disc of radius `r` into a ball. */
function Ball({ r, colour, children }: { r: number; colour: string; children?: ReactNode }) {
  const y = 44 - r;
  return (
    <>
      <circle cx="24" cy={y} r={r} fill={colour} />
      {children}
      <path d={`M${24 + r * 0.71} ${y - r * 0.71}A${r} ${r} 0 1 1 ${24 - r * 0.71} ${y + r * 0.71}A${r * 1.25} ${r * 1.25} 0 0 0 ${24 + r * 0.71} ${y - r * 0.71}Z`} fill="#2b1b10" opacity="0.32" />
      <ellipse cx={24 - r * 0.38} cy={y - r * 0.42} rx={r * 0.26} ry={r * 0.17} fill="#fff6dc" opacity="0.6" transform={`rotate(-42 ${24 - r * 0.38} ${y - r * 0.42})`} />
    </>
  );
}

/** One picture per object; sizes are in the right order, not to scale. */
const DRAWINGS: Record<ObjectId, ReactNode> = {
  cannonball: <Ball r={16} colour="#45413d" />,
  musketBall: <Ball r={8} colour="#8b8a88" />,
  apple: (
    <>
      <Ball r={14} colour="#b5392b" />
      <path d="M24 19C24 14 25 11 28 8" fill="none" stroke="#5a3a1c" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M26 13C30 8 35 9 38 11C34 16 29 16 26 13Z" fill="#6f8a3a" />
    </>
  ),
  basketball: (
    <Ball r={20} colour="#c9692b">
      <path d="M4 24H44M24 4V44M10 10C18 18 18 30 10 38M38 10C30 18 30 30 38 38" fill="none" stroke="#3a2012" strokeWidth="1.6" />
    </Ball>
  ),
  pingPongBall: <Ball r={10} colour="#f7efdf" />,
  feather: (
    <>
      <path d="M9 42C10 26 20 10 40 5C41 22 32 35 14 37Z" fill="#fbf3e2" stroke="#8a7355" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M7 45C14 32 24 19 38 7M18 30L17 21M23 24L22 14M22 27L31 27M28 20L37 18" fill="none" stroke="#8a7355" strokeWidth="1.4" strokeLinecap="round" />
    </>
  ),
  hammer: (
    <>
      <rect x="21" y="13" width="6" height="31" rx="2.5" fill="#9c6a3c" stroke="#5d3b1e" strokeWidth="1.2" />
      <rect x="20.5" y="14" width="7" height="3" rx="1" fill="#777a80" />
      <path d="M9 7H29L41 11.5L39 14.5L29 13H9Z" fill="#6b6e74" stroke="#3c3f44" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M10 8.2H29L39 11.6" fill="none" stroke="#d5d8dc" strokeWidth="1" opacity="0.65" strokeLinecap="round" />
    </>
  ),
};

/** Shows one object, 48 pixels large, standing on the lower edge. */
export function ObjectDrawing({ id }: { id: ObjectId }) {
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      {DRAWINGS[id]}
    </svg>
  );
}
