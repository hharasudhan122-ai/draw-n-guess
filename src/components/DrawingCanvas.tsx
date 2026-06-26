import { useCallback, useEffect, useRef, useState } from 'react';
import type { DrawStroke } from '@/types/game';

interface Props {
  strokes: DrawStroke[];
  isDrawer: boolean;
  onStroke: (stroke: DrawStroke) => void;
  onClear: () => void;
}

const COLORS = [
  '#000000','#FFFFFF','#EF4444','#F97316','#FBBF24',
  '#22C55E','#3B82F6','#8B5CF6','#EC4899','#6B7280',
  '#92400E','#065F46','#1E40AF','#581C87','#881337',
  '#FFCC00','#29ABE2','#7B2FBE',
];
const BRUSH_SIZES = [4, 8, 14, 22];

function hexToRgb(hex: string): [number,number,number] {
  const n = parseInt(hex.replace('#',''), 16);
  return [(n>>16)&255, (n>>8)&255, n&255];
}
function colorDist(data: Uint8ClampedArray, off: number, r: number, g: number, b: number) {
  return Math.abs(data[off]-r) + Math.abs(data[off+1]-g) + Math.abs(data[off+2]-b);
}
function floodFill(ctx: CanvasRenderingContext2D, sx: number, sy: number, hex: string) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const img = ctx.getImageData(0,0,w,h);
  const d   = img.data;
  const xi = Math.round(sx), yi = Math.round(sy);
  if (xi<0||yi<0||xi>=w||yi>=h) return;
  const si = (yi*w+xi)*4;
  const sr=d[si], sg=d[si+1], sb=d[si+2];
  const [fr,fg,fb] = hexToRgb(hex);
  if (sr===fr&&sg===fg&&sb===fb) return;
  const TOLS = 30;
  const stack = [xi+yi*w];
  const vis   = new Uint8Array(w*h);
  vis[xi+yi*w] = 1;
  while (stack.length) {
    const idx = stack.pop()!;
    const x = idx%w, y = (idx-x)/w, off = idx*4;
    if (colorDist(d,off,sr,sg,sb)>TOLS) continue;
    d[off]=fr; d[off+1]=fg; d[off+2]=fb; d[off+3]=255;
    const nb = [x>0?idx-1:-1, x<w-1?idx+1:-1, y>0?idx-w:-1, y<h-1?idx+w:-1];
    for (const n of nb) { if (n>=0&&!vis[n]) { vis[n]=1; stack.push(n); } }
  }
  ctx.putImageData(img,0,0);
}

export function DrawingCanvas({ strokes, isDrawer, onStroke, onClear }: Props) {
  const canvasRef  = useRef<HTMLCanvasElement>(null);
  const [color, setColor]       = useState('#000000');
  const [brushSize, setBrushSize] = useState(8);
  const [tool, setTool]         = useState<'pen'|'eraser'|'fill'>('pen');
  const isDrawingRef  = useRef(false);
  const currentPtsRef = useRef<[number,number][]>([]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#FFFFFF'; ctx.fillRect(0,0,canvas.width,canvas.height);
    for (const s of strokes) {
      if (s.tool==='fill') { if(s.points.length) floodFill(ctx,s.points[0][0],s.points[0][1],s.color); continue; }
      if (s.points.length<2) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.tool==='eraser'?'#FFFFFF':s.color;
      ctx.lineWidth=s.width; ctx.lineCap='round'; ctx.lineJoin='round';
      ctx.moveTo(s.points[0][0],s.points[0][1]);
      for (let i=1;i<s.points.length;i++) ctx.lineTo(s.points[i][0],s.points[i][1]);
      ctx.stroke();
    }
  }, [strokes]);

  useEffect(()=>{ redraw(); },[redraw]);

  useEffect(()=>{
    const canvas=canvasRef.current; if(!canvas) return;
    const obs = new ResizeObserver(()=>{
      const r=canvas.getBoundingClientRect();
      canvas.width=r.width; canvas.height=r.height; redraw();
    });
    obs.observe(canvas);
    return ()=>obs.disconnect();
  },[redraw]);

  function getPos(e: React.PointerEvent<HTMLCanvasElement>): [number,number] {
    const c=canvasRef.current!; const r=c.getBoundingClientRect();
    return [((e.clientX-r.left)/r.width)*c.width, ((e.clientY-r.top)/r.height)*c.height];
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawer) return;
    const pos=getPos(e);
    if (tool==='fill') {
      const ctx=canvasRef.current!.getContext('2d')!;
      floodFill(ctx,pos[0],pos[1],color);
      onStroke({points:[pos],color,width:0,tool:'fill'});
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current=true;
    currentPtsRef.current=[pos];
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!isDrawer||!isDrawingRef.current||tool==='fill') return;
    const pos=getPos(e); currentPtsRef.current.push(pos);
    const ctx=canvasRef.current!.getContext('2d')!;
    const pts=currentPtsRef.current;
    if (pts.length>=2) {
      ctx.beginPath();
      ctx.strokeStyle=tool==='eraser'?'#FFFFFF':color;
      ctx.lineWidth=brushSize; ctx.lineCap='round'; ctx.lineJoin='round';
      ctx.moveTo(pts[pts.length-2][0],pts[pts.length-2][1]);
      ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
      ctx.stroke();
    }
  }

  function onUp() {
    if (!isDrawer||!isDrawingRef.current) return;
    isDrawingRef.current=false;
    const pts=currentPtsRef.current;
    if (pts.length>=2) onStroke({points:pts,color,width:brushSize,tool: tool as 'pen'|'eraser'});
    currentPtsRef.current=[];
  }

  const cursor = !isDrawer?'default': tool==='eraser'?'cell':'crosshair';

  return (
    <div className="dcanvas-wrap">
      <div className="dcanvas-frame">
        <canvas
          ref={canvasRef}
          className="dcanvas"
          style={{ cursor, touchAction:'none' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
        />
        {!isDrawer && (
          <div className="dcanvas-overlay-label">👀 Watching…</div>
        )}
      </div>

      {isDrawer && (
        <div className="toolbar">
          {/* Tools */}
          <div className="tool-group">
            {([['pen','✏️','Pen'],['fill','🪣','Fill'],['eraser','🧹','Eraser']] as const).map(([t,emoji,label])=>(
              <button
                key={t}
                className={`tool-btn ${tool===t?'tool-btn--active':''}`}
                onClick={()=>setTool(t)}
                title={label}
              >{emoji}</button>
            ))}
            <button className="tool-btn tool-btn--red" onClick={onClear} title="Clear all">🗑️</button>
          </div>

          {/* Color palette */}
          <div className="color-palette">
            {COLORS.map(c=>(
              <button
                key={c}
                className={`color-swatch ${color===c?'color-swatch--active':''}`}
                style={{ background:c, border: c==='#FFFFFF'?'2px solid #CCC':'2px solid transparent' }}
                onClick={()=>{ setColor(c); if(tool==='eraser') setTool('pen'); }}
                title={c}
              />
            ))}
          </div>

          {/* Brush sizes */}
          {tool!=='fill' && (
            <div className="brush-sizes">
              {BRUSH_SIZES.map(s=>(
                <button
                  key={s}
                  className={`brush-btn ${brushSize===s?'brush-btn--active':''}`}
                  onClick={()=>setBrushSize(s)}
                >
                  <span style={{
                    display:'block', width:s, height:s, borderRadius:'50%',
                    background: color==='#FFFFFF'?'#888':color,
                    border: color==='#FFFFFF'?'1px solid #999':'none',
                  }}/>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <style>{`
        .dcanvas-wrap { display:flex; flex-direction:column; gap:var(--space-2); width:100%; }
        .dcanvas-frame {
          position:relative;
          border: 3px solid var(--ink);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-card);
          overflow: hidden;
          background: white;
        }
        .dcanvas {
          width:100%; aspect-ratio:4/3; display:block; background:white;
        }
        .dcanvas-overlay-label {
          position:absolute; bottom:10px; right:14px;
          background:rgba(255,255,255,0.85); border:2px solid var(--ink);
          border-radius:999px; padding:3px 12px;
          font-size:12px; font-weight:800; color:var(--ink);
          pointer-events:none;
        }
        .toolbar {
          display:flex; flex-wrap:wrap; gap:var(--space-2); align-items:center;
          background:white; border:2.5px solid var(--ink); border-radius:var(--radius-md);
          padding:var(--space-3); box-shadow:var(--shadow-card);
        }
        .tool-group { display:flex; gap:6px; }
        .tool-btn {
          background:white; border:2px solid var(--ink); border-radius:var(--radius-sm);
          padding:6px 10px; font-size:16px; line-height:1;
          box-shadow:2px 2px 0 var(--ink); transition:transform 0.1s, box-shadow 0.1s;
        }
        .tool-btn:hover   { transform:translate(-1px,-1px); box-shadow:3px 3px 0 var(--ink); }
        .tool-btn--active { background:var(--sun); border-color:var(--ink); }
        .tool-btn--red:hover { border-color:var(--coral); box-shadow:2px 2px 0 var(--coral); }
        .color-palette { display:flex; flex-wrap:wrap; gap:5px; flex:1; }
        .color-swatch {
          width:24px; height:24px; border-radius:50%; padding:0;
          transition:transform 0.1s, box-shadow 0.1s;
          box-shadow:1px 1px 0 rgba(0,0,0,0.2);
        }
        .color-swatch--active { transform:scale(1.35); box-shadow:0 0 0 2.5px var(--ink); }
        .brush-sizes { display:flex; gap:var(--space-2); align-items:center; }
        .brush-btn {
          background:white; border:2px solid var(--ink); border-radius:50%;
          width:36px; height:36px; display:flex; align-items:center; justify-content:center;
          padding:0; transition:transform 0.1s, box-shadow 0.1s;
          box-shadow:2px 2px 0 var(--ink);
        }
        .brush-btn:hover   { transform:translate(-1px,-1px); box-shadow:3px 3px 0 var(--ink); }
        .brush-btn--active { background:var(--sky); }
      `}</style>
    </div>
  );
}
