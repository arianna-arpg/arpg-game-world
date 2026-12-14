import { statusInkPath } from './statusInk';

type Pen = CanvasRenderingContext2D;

/** Browser canvases use cached native paths. Canvas command recorders can
 * replay the same shapes directly. The authored subset uses absolute pen
 * commands only, with no transform or style baked into a stencil. */
export function stencil(c: Pen, source: string): Path2D | undefined {
  if (typeof Path2D !== 'undefined') return statusInkPath(source);
  const tokens = source.match(/[A-Za-z]|-?(?:\d*\.)?\d+/g)!;
  let i = 0, x = 0, y = 0, firstX = 0, firstY = 0, op = '';
  const next = () => Number(tokens[i++]);
  c.beginPath();
  while (i < tokens.length) {
    if (/^[A-Za-z]/.test(tokens[i])) op = tokens[i++];
    switch (op) {
      case 'M': c.moveTo(firstX = x = next(), firstY = y = next()); op = 'L'; break;
      case 'L': c.lineTo(x = next(), y = next()); break;
      case 'H': c.lineTo(x = next(), y); break;
      case 'V': c.lineTo(x, y = next()); break;
      case 'Q': c.quadraticCurveTo(next(), next(), x = next(), y = next()); break;
      case 'C': c.bezierCurveTo(next(), next(), next(), next(), x = next(), y = next()); break;
      case 'Z': c.closePath(); x = firstX; y = firstY; op = ''; break;
      default: throw Error('Unsupported stencil command ' + op);
    }
  }
  return undefined;
}

export function fillStencil(c: Pen, path?: Path2D, rule: CanvasFillRule = 'nonzero'): void {
  if (path) c.fill(path,rule); else c.fill(rule);
}

export function strokeStencil(c: Pen, path?: Path2D): void {
  if (path) c.stroke(path); else c.stroke();
}
