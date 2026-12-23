/**
 * print.service
 * Version imprimable : la carte en poster découpé en pages A4 (avec recouvrement
 * pour l'assemblage) et un index des lieux, le tout dans un seul PDF.
 * Le PDF est écrit à la main : chaque page est une image JPEG.
 */
import { appState } from '../core/state.js';
import { assetDefinition } from '../drawing/assets.js';
import { toolOptions } from '../models/editor.model.js';
import type { MapItem } from '../models/map.model.js';
import { exportFileName, renderMapCanvas, saveFile } from './export.service.js';
import { toast } from '../shared/toast.service.js';

/** Page A4 à 150 points par pouce. */
const DPI = 150,
  MM = DPI / 25.4,
  A4 = { w: Math.round(210 * MM), h: Math.round(297 * MM) },
  MARGIN = Math.round(8 * MM),
  OVERLAP = Math.round(6 * MM);

interface PrintOptions {
  /** Nombre de pages dans la largeur du poster. */
  cols: number;
  index: boolean;
  /** Notes à écrire dans l'index, sous chaque lieu. */
  playerNotes: boolean;
  secretNotes: boolean;
  /** Imprimer la carte avec sa légende. */
  legend: boolean;
}

/** Orientation et découpage du poster. */
export function posterPlan(cols: number) {
  const Wu = appState.currentMap.w * appState.cellSize,
    Hu = appState.currentMap.h * appState.cellSize,
    land = Wu >= Hu,
    pw = land ? A4.h : A4.w,
    ph = land ? A4.w : A4.h,
    uw = pw - 2 * MARGIN,
    uh = ph - 2 * MARGIN - Math.round(6 * MM); // place pour la légende de page
  let imgW = cols * uw - (cols - 1) * OVERLAP,
    S = imgW / Wu,
    imgH = Math.round(Hu * S),
    rows = Math.max(1, Math.ceil((imgH - OVERLAP) / (uh - OVERLAP)));
  // si la dernière rangée n'aurait qu'une mince bande, on réduit un peu la carte pour l'éviter
  if (rows > 1) {
    const fitH = (rows - 1) * (uh - OVERLAP) + OVERLAP;
    if (fitH / imgH > 0.88) {
      S *= fitH / imgH;
      imgW = Math.floor(Wu * S);
      imgH = Math.floor(Hu * S);
      rows--;
    }
  }
  return { land, pw, ph, uw, uh, cols, rows, S, imgW, imgH, cmW: (imgW / MM / 10).toFixed(0), cmH: (imgH / MM / 10).toFixed(0) };
}

const ROWS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const pageName = (r, c) => ROWS[r] + (c + 1);

/** Page du poster sur laquelle tombe le point (x, y) de la carte. */
function pageOf(P, x, y) {
  const px = x * P.S,
    py = y * P.S,
    c = Math.min(P.cols - 1, Math.floor(px / (P.uw - OVERLAP))),
    r = Math.min(P.rows - 1, Math.floor(py / (P.uh - OVERLAP)));
  return pageName(Math.max(0, r), Math.max(0, c));
}

/* ------------------------------------------------------------------ */
/* Pages du poster                                                     */
/* ------------------------------------------------------------------ */

function posterPages(P, map: HTMLCanvasElement) {
  const pages: HTMLCanvasElement[] = [];
  for (let r = 0; r < P.rows; r++)
    for (let c = 0; c < P.cols; c++) {
      const cv = document.createElement('canvas');
      cv.width = P.pw;
      cv.height = P.ph;
      const x = cv.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, P.pw, P.ph);
      const sx = c * (P.uw - OVERLAP),
        sy = r * (P.uh - OVERLAP),
        w = Math.min(P.uw, map.width - sx),
        h = Math.min(P.uh, map.height - sy);
      if (w > 0 && h > 0) x.drawImage(map, sx, sy, w, h, MARGIN, MARGIN, w, h);
      // bandes de recouvrement (à coller sous la page voisine)
      x.save();
      x.strokeStyle = 'rgba(80,80,80,.55)';
      x.setLineDash([10, 8]);
      x.lineWidth = 2;
      if (c < P.cols - 1) {
        x.beginPath();
        x.moveTo(MARGIN + P.uw - OVERLAP, MARGIN);
        x.lineTo(MARGIN + P.uw - OVERLAP, MARGIN + h);
        x.stroke();
      }
      if (r < P.rows - 1) {
        x.beginPath();
        x.moveTo(MARGIN, MARGIN + P.uh - OVERLAP);
        x.lineTo(MARGIN + w, MARGIN + P.uh - OVERLAP);
        x.stroke();
      }
      x.restore();
      // repères de coupe aux coins
      x.strokeStyle = '#555';
      x.lineWidth = 2;
      const L = 18;
      for (const [cx, cy, dx, dy] of [
        [MARGIN, MARGIN, -1, -1],
        [MARGIN + w, MARGIN, 1, -1],
        [MARGIN, MARGIN + h, -1, 1],
        [MARGIN + w, MARGIN + h, 1, 1],
      ]) {
        x.beginPath();
        x.moveTo(cx + dx * 4, cy);
        x.lineTo(cx + dx * (4 + L), cy);
        x.moveTo(cx, cy + dy * 4);
        x.lineTo(cx, cy + dy * (4 + L));
        x.stroke();
      }
      // légende de page
      x.fillStyle = '#333';
      x.font = `600 ${Math.round(3.2 * MM)}px "Alegreya Sans", sans-serif`;
      x.textBaseline = 'bottom';
      x.fillText(
        `${appState.currentMap.name} · page ${pageName(r, c)} (rangée ${ROWS[r]}, colonne ${c + 1}) sur ${P.rows * P.cols}` +
          (P.rows * P.cols > 1 ? ' · les pointillés marquent la bande à recouvrir' : ''),
        MARGIN,
        P.ph - Math.round(4 * MM),
      );
      pages.push(cv);
    }
  return pages;
}

/* ------------------------------------------------------------------ */
/* Index des lieux                                                     */
/* ------------------------------------------------------------------ */

/** Lignes de texte coupées à la largeur `w`. */
function wrap(x: CanvasRenderingContext2D, text: string, w: number) {
  const out: string[] = [];
  for (const para of String(text).split(/\n+/)) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      if (!word) continue;
      const t = line ? line + ' ' + word : word;
      if (x.measureText(t).width > w && line) {
        out.push(line);
        line = word;
      } else line = t;
    }
    if (line) out.push(line);
  }
  return out;
}

function realmAt(o) {
  if (!appState.currentMap.realm || !appState.currentMap.realms) return '';
  const cx = Math.floor(o.x / appState.cellSize),
    cy = Math.floor(o.y / appState.cellSize);
  if (cx < 0 || cy < 0 || cx >= appState.currentMap.w || cy >= appState.currentMap.h) return '';
  const c = appState.currentMap.realm[cy * appState.currentMap.w + cx],
    r = appState.currentMap.realms.find((q) => q.c === c);
  return r ? r.name : '';
}

/** Ce que l'index écrit sous un lieu : ses notes demandées, la secrète marquée « MJ » pour ne pas la lire à voix haute. */
export function indexNoteOf(place: MapItem, { playerNotes, secretNotes }: PrintOptions): string {
  const playerNote = playerNotes ? (place.playerNote || '').trim() : '',
    secretNote = secretNotes ? (place.note || '').trim() : '';
  return [playerNote, secretNote && `MJ : ${secretNote}`].filter(Boolean).join('\n');
}

function indexPages(P, printOptions: PrintOptions) {
  const items = appState.currentMap.objs
    .filter((o) => o.t !== 'text' && (o.label || '').trim() && assetDefinition(o.t))
    .map((o) => ({ name: o.label.trim(), type: assetDefinition(o.t).n, realm: realmAt(o), page: pageOf(P, o.x, o.y), note: indexNoteOf(o, printOptions) }))
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  if (!items.length) return [];
  const pages: HTMLCanvasElement[] = [];
  const W = A4.w,
    H = A4.h,
    m = Math.round(16 * MM),
    body = Math.round(3.9 * MM),
    small = Math.round(3.3 * MM),
    lh = Math.round(body * 1.35),
    colW = W - 2 * m;
  let cv: HTMLCanvasElement, x: CanvasRenderingContext2D, y: number;
  const newPage = () => {
    cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    x = cv.getContext('2d');
    x.fillStyle = '#fbf8f1';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#2a2018';
    x.textBaseline = 'alphabetic';
    y = m;
    if (!pages.length) {
      x.font = `700 ${Math.round(9 * MM)}px Cinzel, serif`;
      y += Math.round(9 * MM);
      x.fillText(appState.currentMap.name, m, y);
      x.font = `italic ${Math.round(4.6 * MM)}px "IM Fell English", serif`;
      y += Math.round(7 * MM);
      x.fillText('Index des lieux', m, y);
      y += Math.round(4 * MM);
      x.strokeStyle = '#8a6a48';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(m, y);
      x.lineTo(W - m, y);
      x.stroke();
      y += Math.round(7 * MM);
    }
    pages.push(cv);
  };
  newPage();
  for (const it of items) {
    x.font = `${body}px "Alegreya Sans", sans-serif`;
    const noteLines = it.note ? wrap(x, it.note, colW - Math.round(4 * MM)) : [];
    const need = lh * 1.2 + small * 1.5 + noteLines.length * lh + Math.round(3 * MM);
    if (y + Math.min(need, lh * 6) > H - m) {
      newPage();
    }
    x.font = `700 ${Math.round(body * 1.15)}px "Alegreya Sans", sans-serif`;
    x.fillStyle = '#2a2018';
    x.fillText(it.name, m, y);
    const nw = x.measureText(it.name).width;
    x.font = `${small}px "Alegreya Sans", sans-serif`;
    x.fillStyle = '#6b5a48';
    x.fillText(`  ${it.type}${it.realm ? ' · ' + it.realm : ''}`, m + nw, y);
    x.textAlign = 'right';
    x.fillText('page ' + it.page, W - m, y);
    x.textAlign = 'left';
    y += Math.round(lh * 1.05);
    x.font = `${body}px "Alegreya Sans", sans-serif`;
    x.fillStyle = '#2a2018';
    for (const l of noteLines) {
      if (y > H - m) {
        newPage();
        x.font = `${body}px "Alegreya Sans", sans-serif`;
        x.fillStyle = '#2a2018';
      }
      x.fillText(l, m + Math.round(4 * MM), y);
      y += lh;
    }
    y += Math.round(3 * MM);
  }
  return pages;
}

/* ------------------------------------------------------------------ */
/* Écriture du PDF                                                     */
/* ------------------------------------------------------------------ */

async function jpegBytes(cv: HTMLCanvasElement) {
  const b = await new Promise<Blob | null>((r) => cv.toBlob(r, 'image/jpeg', 0.9));
  if (!b) throw new Error('jpeg');
  return new Uint8Array(await b.arrayBuffer());
}

/** PDF dont chaque page est une image plein format. */
async function buildPdf(pages: HTMLCanvasElement[]) {
  const enc = new TextEncoder(),
    parts: Uint8Array[] = [],
    offs: number[] = [];
  let len = 0;
  const put = (d: Uint8Array | string) => {
    const u = typeof d === 'string' ? enc.encode(d) : d;
    parts.push(u);
    len += u.length;
  };
  const obj = (n: number, body: string | (() => void)) => {
    offs[n] = len;
    put(`${n} 0 obj\n`);
    if (typeof body === 'string') put(body);
    else body();
    put('\nendobj\n');
  };
  put('%PDF-1.4\n%âãÏÓ\n');
  const N = pages.length,
    kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${N} >>`);
  for (let i = 0; i < N; i++) {
    const cv = pages[i],
      wPt = (cv.width / DPI) * 72,
      hPt = (cv.height / DPI) * 72,
      p = 3 + i * 3,
      img = await jpegBytes(cv),
      content = `q ${wPt.toFixed(2)} 0 0 ${hPt.toFixed(2)} 0 0 cm /Im0 Do Q`;
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt.toFixed(2)} ${hPt.toFixed(2)}] /Resources << /XObject << /Im0 ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`);
    obj(p + 1, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`);
      put(img);
      put('\nendstream');
    });
    obj(p + 2, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  }
  const xref = len,
    total = 3 + N * 3;
  let x = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let n = 1; n < total; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
  put(x + `trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

/** Crée et propose le PDF imprimable. */
export async function exportPrint(o: PrintOptions) {
  const P = posterPlan(o.cols);
  toast('Préparation du PDF…');
  await new Promise((r) => setTimeout(r, 30));
  const hid = toolOptions.hiddenLayers.notes;
  toolOptions.hiddenLayers.notes = true; // les annotations MJ ne s'impriment jamais
  let map: HTMLCanvasElement;
  try {
    map = renderMapCanvas(P.S, o.legend);
  } finally {
    toolOptions.hiddenLayers.notes = hid;
  }
  const pages = posterPages(P, map);
  if (o.index) pages.push(...indexPages(P, o));
  const pdf = await buildPdf(pages);
  saveFile(exportFileName('pdf'), pdf, () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(pdf);
    a.download = exportFileName('pdf');
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  return pages.length;
}
