import * as THREE from 'three';

export interface Print { texture: THREE.CanvasTexture; /** Length of one repeat, in ribbon widths. */ ratio: number }

const MAX = 8192;
export const RIBBON_FONT = '"Schibsted Grotesk Variable", sans-serif';

/** What fits on a ribbon: one line, in capitals, cut at a word. */
export function ribbonLine(text: string, max = 130): string {
  const flat = text.replace(/\s+/g, ' ').trim().toUpperCase();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max), space = cut.lastIndexOf(' ');
  return cut.slice(0, space > max * 0.6 ? space : max).replace(/[\s,.;:]+$/, '') + '…';
}

/** Prints a line as a mask: white is ink, black is cloth. Colours are applied in the shader. */
export function printText(text: string, height = 128): Print {
  const canvas = document.createElement('canvas'), line = ribbonLine(text) || ' ';
  let g = canvas.getContext('2d')!;
  const font = `620 ${height * 0.84}px ${RIBBON_FONT}`, gap = height * 1.05;
  g.font = font;
  g.letterSpacing = `${height * 0.012}px`;
  const natural = Math.max(height * 2, g.measureText(line).width + gap), width = Math.min(MAX, Math.ceil(natural)), squeeze = width / natural;
  canvas.width = width; canvas.height = height;
  g = canvas.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, width, height);
  // Selvedge: the tighter weave along both edges.
  g.fillStyle = '#1c1c1c'; g.fillRect(0, height * 0.045, width, height * 0.018); g.fillRect(0, height * 0.937, width, height * 0.018);
  g.fillStyle = '#fff'; g.font = font; g.letterSpacing = `${height * 0.012}px`; g.textBaseline = 'alphabetic';
  g.setTransform(squeeze, 0, 0, 1, 0, 0);
  g.fillText(line, gap / 2, height * 0.795);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = 16;
  return { texture, ratio: natural / height };
}
