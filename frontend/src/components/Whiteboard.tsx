'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { ArrowRight, Circle, Download, Eraser, Minus, Pencil, Square, Trash2, Type } from 'lucide-react';
import Popover from './Popover';
import type { Socket } from 'socket.io-client';

interface Point { x: number; y: number; }

interface DrawAction {
  id: string;
  type: 'path' | 'rectangle' | 'circle' | 'line' | 'arrow' | 'text';
  color: string;
  strokeSize: number;
  points?: Point[];
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  text?: string;
  isEraser?: boolean;
}

type Tool = 'pen' | 'eraser' | 'text' | 'rectangle' | 'circle' | 'line' | 'arrow';

const TOOLS: { id: Tool; icon: typeof Pencil; label: string }[] = [
  { id: 'pen', icon: Pencil, label: 'Pen' },
  { id: 'eraser', icon: Eraser, label: 'Eraser' },
  { id: 'text', icon: Type, label: 'Text' },
  { id: 'rectangle', icon: Square, label: 'Rectangle' },
  { id: 'circle', icon: Circle, label: 'Circle' },
  { id: 'line', icon: Minus, label: 'Line' },
  { id: 'arrow', icon: ArrowRight, label: 'Arrow' },
];

const STROKE_SIZES = [2, 4, 6, 10, 16];
// The board is always white paper, so everyone in the room sees the same ink.
const COLORS: { value: string; name: string }[] = [
  { value: '#1d1814', name: 'Black' }, { value: '#5b6475', name: 'Grey' }, { value: '#d92d3a', name: 'Red' },
  { value: '#e8651a', name: 'Orange' }, { value: '#c79200', name: 'Yellow' }, { value: '#17874f', name: 'Green' },
  { value: '#2b5fd9', name: 'Blue' }, { value: '#6848d2', name: 'Violet' },
];

function drawActionOnCanvas(ctx: CanvasRenderingContext2D, action: DrawAction) {
  ctx.save();

  if (action.isEraser) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
  } else {
    ctx.strokeStyle = action.color;
    ctx.fillStyle = action.color;
  }

  ctx.lineWidth = action.strokeSize;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (action.type) {
    case 'path': {
      if (!action.points || action.points.length < 2) {
        if (action.points && action.points.length === 1) {
          ctx.beginPath();
          ctx.arc(action.points[0].x, action.points[0].y, action.strokeSize / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      ctx.beginPath();
      ctx.moveTo(action.points[0].x, action.points[0].y);
      for (let i = 1; i < action.points.length; i++) {
        ctx.lineTo(action.points[i].x, action.points[i].y);
      }
      ctx.stroke();
      break;
    }
    case 'rectangle': {
      if (action.startX === undefined || action.startY === undefined || action.endX === undefined || action.endY === undefined) break;
      const x = Math.min(action.startX, action.endX);
      const y = Math.min(action.startY, action.endY);
      const w = Math.abs(action.endX - action.startX);
      const h = Math.abs(action.endY - action.startY);
      ctx.strokeRect(x, y, w, h);
      break;
    }
    case 'circle': {
      if (action.startX === undefined || action.startY === undefined || action.endX === undefined || action.endY === undefined) break;
      const cx = (action.startX + action.endX) / 2;
      const cy = (action.startY + action.endY) / 2;
      const rx = Math.abs(action.endX - action.startX) / 2;
      const ry = Math.abs(action.endY - action.startY) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'line':
    case 'arrow': {
      if (action.startX === undefined || action.startY === undefined || action.endX === undefined || action.endY === undefined) break;
      ctx.beginPath();
      ctx.moveTo(action.startX, action.startY);
      ctx.lineTo(action.endX, action.endY);
      ctx.stroke();

      if (action.type === 'arrow') {
        const angle = Math.atan2(action.endY - action.startY, action.endX - action.startX);
        const headLen = Math.max(10, action.strokeSize * 3);
        ctx.beginPath();
        ctx.moveTo(action.endX, action.endY);
        ctx.lineTo(action.endX - headLen * Math.cos(angle - Math.PI / 6), action.endY - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(action.endX - headLen * Math.cos(angle + Math.PI / 6), action.endY - headLen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        if (action.isEraser) {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = 'rgba(0,0,0,1)';
        }
        ctx.fill();
      }
      break;
    }
    case 'text': {
      if (action.text === undefined || action.startX === undefined || action.startY === undefined) break;
      const fontSize = Math.max(14, action.strokeSize * 4);
      ctx.font = `${fontSize}px Archivo, system-ui, sans-serif`;
      ctx.fillStyle = action.isEraser ? 'rgba(0,0,0,1)' : action.color;
      if (action.isEraser) ctx.globalCompositeOperation = 'destination-out';
      ctx.fillText(action.text, action.startX, action.startY);
      break;
    }
  }

  ctx.restore();
}

interface Props {
  socket: Socket | null;
  roomId: string;
}

export default function Whiteboard({ socket, roomId }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#1d1814');
  const [strokeSize, setStrokeSize] = useState(4);
  const [actions, setActions] = useState<DrawAction[]>([]);

  const actionsRef = useRef<DrawAction[]>([]);
  const isDrawingRef = useRef(false);
  const startPosRef = useRef<Point | null>(null);
  const currentPathRef = useRef<Point[]>([]);
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);
  const textPosRef = useRef<Point | null>(null);
  const [textInput, setTextInput] = useState('');
  const [textInputVisible, setTextInputVisible] = useState(false);

  // Keep actionsRef in sync
  useEffect(() => {
    actionsRef.current = actions;
  }, [actions]);

  // Socket events
  useEffect(() => {
    if (!socket) return;

    const handleDraw = (action: DrawAction) => {
      setActions(prev => [...prev, action]);
    };

    const handleState = (boardActions: DrawAction[]) => {
      setActions(boardActions);
    };

    const handleClear = () => {
      setActions([]);
    };

    socket.on('whiteboard-draw', handleDraw);
    socket.on('whiteboard-state', handleState);
    socket.on('whiteboard-clear', handleClear);

    socket.emit('whiteboard-request-state');

    return () => {
      socket.off('whiteboard-draw', handleDraw);
      socket.off('whiteboard-state', handleState);
      socket.off('whiteboard-clear', handleClear);
    };
  }, [socket]);

  // Canvas resize
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resize = () => {
      const canvas = canvasRef.current;
      const overlay = overlayRef.current;
      if (!canvas || !overlay) return;

      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext('2d')!;
      ctx.scale(dpr, dpr);

      overlay.width = rect.width * dpr;
      overlay.height = rect.height * dpr;
      overlay.style.width = `${rect.width}px`;
      overlay.style.height = `${rect.height}px`;
      const oCtx = overlay.getContext('2d')!;
      oCtx.scale(dpr, dpr);

      redrawAll();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    return () => ro.disconnect();
  }, []);

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);

    for (const action of actionsRef.current) {
      drawActionOnCanvas(ctx, action);
    }
    ctx.restore();
  }, []);

  // Redraw when actions change
  useEffect(() => {
    redrawAll();
  }, [actions, redrawAll]);

  const getPos = useCallback((e: React.PointerEvent): Point | null => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return rect ? { x: e.clientX - rect.left, y: e.clientY - rect.top } : null;
  }, []);

  // Draw preview on overlay
  const drawPreview = useCallback((start: Point, current: Point) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.scale(dpr, dpr);

    const previewAction: DrawAction = {
      id: 'preview',
      type: tool === 'eraser' ? 'path' : (tool as DrawAction['type']),
      color,
      strokeSize,
      startX: start.x,
      startY: start.y,
      endX: current.x,
      endY: current.y,
      isEraser: tool === 'eraser',
    };

    if (tool === 'pen' || tool === 'eraser') {
      previewAction.points = [...currentPathRef.current];
      if (tool === 'eraser') { previewAction.isEraser = false; previewAction.color = 'rgba(20,24,33,0.18)'; }
      previewAction.type = 'path';
    } else if (tool === 'text') {
      ctx.restore();
      return;
    }

    drawActionOnCanvas(ctx, previewAction);
    ctx.restore();
  }, [tool, color, strokeSize]);

  // Clear overlay
  const clearOverlay = useCallback(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.restore();
  }, []);

  const emitAction = useCallback((action: DrawAction) => {
    if (!socket) return;
    socket.emit('whiteboard-draw', action);
  }, [socket]);

  // Mouse/touch handlers
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    if (!pos) return;

    if (tool === 'text') {
      textPosRef.current = pos;
      setTextInput('');
      setTextInputVisible(true);
      setTimeout(() => textInputRef.current?.focus(), 50);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    startPosRef.current = pos;
    currentPathRef.current = [pos];
  }, [tool, getPos]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    if (!isDrawingRef.current || !startPosRef.current) return;
    const pos = getPos(e);
    if (!pos) return;

    if (tool === 'pen' || tool === 'eraser') {
      currentPathRef.current.push(pos);
      drawPreview(startPosRef.current, pos);
    } else {
      drawPreview(startPosRef.current, pos);
    }
  }, [tool, getPos, drawPreview]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    if (!isDrawingRef.current || !startPosRef.current) return;
    isDrawingRef.current = false;

    const endPos = getPos(e);
    if (!endPos) return;
    const start = startPosRef.current;

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    let action: DrawAction | null = null;

    switch (tool) {
      case 'pen':
        action = {
          id,
          type: 'path',
          color,
          strokeSize,
          points: currentPathRef.current,
          isEraser: false,
        };
        break;
      case 'eraser':
        action = {
          id,
          type: 'path',
          color: '#000000',
          strokeSize,
          points: currentPathRef.current,
          isEraser: true,
        };
        break;
      case 'rectangle':
        action = { id, type: 'rectangle', color, strokeSize, startX: start.x, startY: start.y, endX: endPos.x, endY: endPos.y };
        break;
      case 'circle':
        action = { id, type: 'circle', color, strokeSize, startX: start.x, startY: start.y, endX: endPos.x, endY: endPos.y };
        break;
      case 'line':
        action = { id, type: 'line', color, strokeSize, startX: start.x, startY: start.y, endX: endPos.x, endY: endPos.y };
        break;
      case 'arrow':
        action = { id, type: 'arrow', color, strokeSize, startX: start.x, startY: start.y, endX: endPos.x, endY: endPos.y };
        break;
    }

    if (action) {
      setActions(prev => [...prev, action!]);
      emitAction(action);
    }

    clearOverlay();
    startPosRef.current = null;
    currentPathRef.current = [];
  }, [tool, color, strokeSize, getPos, clearOverlay, emitAction]);

  // Text input submission
  const submitText = useCallback(() => {
    if (!textInput.trim() || !textPosRef.current) { setTextInputVisible(false); return; }
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const action: DrawAction = {
      id,
      type: 'text',
      color,
      strokeSize,
      startX: textPosRef.current.x,
      startY: textPosRef.current.y,
      text: textInput,
    };
    setActions(prev => [...prev, action]);
    emitAction(action);
    setTextInputVisible(false);
    setTextInput('');
    textPosRef.current = null;
  }, [textInput, color, strokeSize, emitAction]);

  const handleTextKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitText();
    }
    if (e.key === 'Escape') {
      setTextInputVisible(false);
      setTextInput('');
      textPosRef.current = null;
    }
  }, [submitText]);

  const handleClear = useCallback(() => {
    setActions([]);
    if (socket) {
      socket.emit('whiteboard-clear');
    }
  }, [socket]);

  const handleDownload = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `whiteboard-${roomId.slice(0, 8)}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [roomId]);

  return (
    <section className="pane flex h-full min-h-0 flex-col" aria-label="Whiteboard">
      <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-1 border-b-2 border-dashed border-hair px-2 py-1.5">
        {TOOLS.map(t => (
          <button key={t.id} type="button" onClick={() => setTool(t.id)} aria-pressed={tool === t.id} aria-label={t.label} title={t.label} className="btn btn-quiet w-10 px-0">
            <t.icon size={17} />
          </button>
        ))}
        <div className="mx-1 h-6 w-0.5 bg-hair" />
        <Popover label="Pen colour" width={212} triggerClass="btn btn-quiet w-10 px-0"
          trigger={<span className="h-5 w-5 rounded-full border border-line" style={{ background: color }} />}>
          {close => (
            <div className="grid grid-cols-4 gap-1">
              {COLORS.map(c => (
                <button key={c.value} type="button" role="menuitemradio" aria-checked={c.value === color} aria-label={c.name} title={c.name} data-item
                  onClick={() => { setColor(c.value); close(); }} className={`grid h-11 place-items-center rounded-md hover:bg-raised ${c.value === color ? 'bg-raised' : ''}`}>
                  <span className="h-6 w-6 rounded-full" style={{ background: c.value }} />
                </button>
              ))}
            </div>
          )}
        </Popover>
        <Popover label={`Line thickness, ${strokeSize} pixels`} width={150} triggerClass="btn btn-quiet px-2 tabular-nums" trigger={`${strokeSize} px`}>
          {close => STROKE_SIZES.map(size => (
            <button key={size} type="button" role="menuitemradio" aria-checked={size === strokeSize} data-item className="menu-item" onClick={() => { setStrokeSize(size); close(); }}>
              <span className="w-14 rounded-full bg-ink" style={{ height: size }} />{size} px
            </button>
          ))}
        </Popover>
        <div className="flex-1" />
        <button type="button" onClick={handleDownload} className="btn btn-quiet px-2" aria-label="Download as PNG" title="Download as PNG"><Download size={17} /></button>
        <Popover label="Clear the board" align="right" width={250} role="dialog" disabled={!actions.length} triggerClass="btn btn-quiet px-2" trigger={<Trash2 size={17} />}>
          {close => (
            <div className="p-2 text-sm">
              <p>Clear the board for everyone in the room? This can&apos;t be undone.</p>
              <div className="mt-3 flex gap-2">
                <button type="button" data-item className="btn btn-line text-bad" onClick={() => { handleClear(); close(); }}>Clear board</button>
                <button type="button" data-item className="btn btn-quiet" onClick={close}>Keep it</button>
              </div>
            </div>
          )}
        </Popover>
      </div>

      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden bg-white">
        {!actions.length && !textInputVisible && <p className="hand pointer-events-none absolute left-5 top-4 text-xl text-[#5c5246]">Draw here. Everyone in the room sees it.</p>}
        <canvas ref={canvasRef} className={`absolute inset-0 touch-none ${tool === 'text' ? 'cursor-text' : 'cursor-crosshair'}`}
          onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} />
        <canvas ref={overlayRef} className="pointer-events-none absolute inset-0" />
        {textInputVisible && textPosRef.current && (
          <textarea ref={textInputRef} value={textInput} onChange={e => setTextInput(e.target.value)} onKeyDown={handleTextKeyDown} onBlur={submitText}
            aria-label="Text to place on the board" placeholder="Type, then press Enter" rows={1}
            className="absolute min-w-[180px] resize-none rounded border border-[#1d1814] bg-white px-2 py-1 text-base text-[#1d1814] outline-none"
            style={{ left: textPosRef.current.x, top: textPosRef.current.y }} />
        )}
      </div>
    </section>
  );
}
