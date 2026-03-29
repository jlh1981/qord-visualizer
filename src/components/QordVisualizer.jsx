'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Window from './Window';

const cats = {
  Evolution: { shape: 'asterisk', label: 'Evolution' },
  Decisions: { shape: 'square', label: 'Decisions' },
  Dependencies: { shape: 'circle', label: 'Dependencies' },
  Rejected: { shape: 'diamond', label: 'Rejected alternatives' },
  Risks: { shape: 'triangle', label: 'Risks' },
  Architecture: { shape: 'hexagon', label: 'Architecture' },
  Scope: { shape: 'pentagon', label: 'Scope boundaries' },
  Open: { shape: 'question', label: 'Open questions' },
};

const views = [
  { key: 'surface', label: 'the deliverable', desc: 'What arrives. The work itself, without the understanding behind it.' },
  { key: 'translated', label: 'the summary', desc: 'The deck. The brief. Compressed, smoothed out, and incomplete.' },
  { key: 'qord', label: 'the qord', desc: 'Every decision, pivot, risk, and breakthrough. Click any shape.' },
];

function Shape({ type, x, y, size, active, onClick }) {
  const s = size / 2;
  const fill = active ? '#fff' : '#000';
  const stroke = active ? '#000' : 'none';
  const sw = active ? 2 : 0;
  const common = { fill, stroke, strokeWidth: sw, opacity: 1, cursor: 'pointer', style: { transition: 'all 0.1s' } };
  const wrap = (child) => <g onClick={onClick} transform={`translate(${x},${y})`}>{child}</g>;
  switch (type) {
    case 'square': return wrap(<rect x={-s} y={-s} width={size} height={size} {...common} />);
    case 'diamond': return wrap(<rect x={-s*0.75} y={-s*0.75} width={size*0.75} height={size*0.75} transform="rotate(45)" {...common} />);
    case 'circle': return wrap(<circle r={s*0.85} {...common} />);
    case 'triangle': return wrap(<polygon points={`0,${-s} ${s},${s*0.7} ${-s},${s*0.7}`} {...common} />);
    case 'hexagon': { const pts = Array.from({length:6},(_,i)=>{const a=(Math.PI/3)*i-Math.PI/2;return `${Math.cos(a)*s},${Math.sin(a)*s}`;}).join(' '); return wrap(<polygon points={pts} {...common} />); }
    case 'pentagon': { const pts = Array.from({length:5},(_,i)=>{const a=(Math.PI*2/5)*i-Math.PI/2;return `${Math.cos(a)*s*0.9},${Math.sin(a)*s*0.9}`;}).join(' '); return wrap(<polygon points={pts} {...common} />); }
    case 'asterisk': { const c = active ? '#fff' : '#000'; const bg = active ? '#000' : 'none'; return wrap(<g style={{transition:'all 0.1s',cursor:'pointer'}}><circle r={s*0.85} fill={bg} stroke={active?'#000':'none'} strokeWidth={active?2:0}/>{[0,60,120].map(a=><line key={a} x1={Math.cos(a*Math.PI/180)*s*0.7} y1={Math.sin(a*Math.PI/180)*s*0.7} x2={Math.cos((a+180)*Math.PI/180)*s*0.7} y2={Math.sin((a+180)*Math.PI/180)*s*0.7} stroke={c} strokeWidth={2} strokeLinecap="round"/>)}</g>); }
    case 'question': return wrap(<g><circle r={s*0.85} {...common} /><text textAnchor="middle" dominantBaseline="central" fontSize={size*0.55} fontWeight="bold" fontFamily="'Silkscreen', monospace" fill={active?'#000':'#fff'} style={{pointerEvents:'none'}}>?</text></g>);
    default: return wrap(<circle r={s*0.85} {...common} />);
  }
}

function MiniShape({ type }) {
  return <svg width={16} height={16} style={{overflow:'visible',display:'block'}}><Shape type={type} x={8} y={8} size={12} active={false} onClick={()=>{}} /></svg>;
}

// Seeded PRNG for deterministic paths
function seededRng(seed) {
  let s = seed;
  return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
}

function clampY(y, h, margin) {
  return Math.max(margin, Math.min(h - margin, y));
}

function surfacePath(w, h) {
  const mid = h / 2, pts = [];
  for (let i = 0; i <= 80; i++) {
    const x = (i / 80) * w;
    const y = mid + Math.sin(i * 0.08) * 2 + Math.sin(i * 0.2) * 1;
    pts.push(`${i === 0 ? 'M' : 'L'}${x},${y}`);
  }
  return { d: pts.join(' '), startY: mid, endY: mid };
}

function translatedPath(w, h) {
  const mid = h / 2, pts = [];
  let firstY = mid, lastY = mid;
  for (let i = 0; i <= 150; i++) {
    const t = i / 150;
    const x = t * w;
    const y = mid + Math.sin(t * Math.PI * 3.5) * 18 + Math.sin(t * Math.PI * 7) * 6 + Math.sin(t * Math.PI * 1.2) * 10;
    if (i === 0) firstY = y;
    if (i === 150) lastY = y;
    pts.push(`${i === 0 ? 'M' : 'L'}${x},${y}`);
  }
  return { d: pts.join(' '), startY: firstY, endY: lastY };
}

function qordPath(w, h, nodeData) {
  const rng = seededRng(42);
  const mid = h / 2;
  const margin = 20;
  const range = (h - margin * 2) / 2;

  const waypoints = [{ x: 0, y: mid, sig: 0 }];
  for (const n of nodeData) {
    const sigMult = n.sig === 'H' ? 1.0 : 0.6;
    const yOff = (rng() - 0.5) * range * 1.6 * sigMult;
    waypoints.push({ x: n.x * w, y: clampY(mid + yOff, h, margin), sig: sigMult });
  }
  waypoints.push({ x: w, y: mid, sig: 0 });
  waypoints.sort((a, b) => a.x - b.x);

  let d = `M ${waypoints[0].x},${waypoints[0].y}`;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const p0 = waypoints[i];
    const p1 = waypoints[i + 1];
    const dx = p1.x - p0.x;
    const tension = 0.3 + rng() * 0.4;
    const avgSig = (p0.sig + p1.sig) / 2;
    const chaos = 0.3 + avgSig * 0.5;
    const cp1x = p0.x + dx * tension;
    const cp1y = clampY(p0.y + (rng() - 0.5) * range * chaos, h, margin);
    const cp2x = p1.x - dx * tension;
    const cp2y = clampY(p1.y + (rng() - 0.5) * range * chaos, h, margin);
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p1.x},${p1.y}`;
  }
  return d;
}

function getNodeY(nodeData, w, h) {
  const rng = seededRng(42);
  const mid = h / 2;
  const margin = 20;
  const range = (h - margin * 2) / 2;
  const yMap = {};
  for (const n of nodeData) {
    const sigMult = n.sig === 'H' ? 1.0 : 0.6;
    const yOff = (rng() - 0.5) * range * 1.6 * sigMult;
    yMap[n.id] = clampY(mid + yOff, h, margin);
  }
  return yMap;
}

export default function QordVisualizer({ nodes }) {
  const [view, setView] = useState('surface');
  const [selectedId, setSelectedId] = useState(null);
  const [svgW, setSvgW] = useState(800);
  const svgRef = useRef(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);
  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);
  const selected = nodes.find((n) => n.id === selectedId);

  // Determine which categories are actually present in this log
  const activeCats = {};
  for (const n of nodes) {
    if (cats[n.cat]) activeCats[n.cat] = cats[n.cat];
  }

  useEffect(() => { const m=()=>{if(svgRef.current)setSvgW(svgRef.current.parentElement.offsetWidth);}; m(); window.addEventListener('resize',m); return()=>window.removeEventListener('resize',m); }, []);
  useEffect(() => { setChatMessages([]); setChatInput(''); setChatError(null); }, [selectedId]);
  useEffect(() => { setSelectedId(null); }, [view]);
  useEffect(() => { if (chatContainerRef.current) chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight; }, [chatMessages]);
  useEffect(() => { if (selected) setTimeout(() => inputRef.current?.focus(), 300); }, [selected]);

  const svgH = 260, pad = 40, drawW = svgW - pad * 2;
  const nodeYMap = getNodeY(nodes, drawW, svgH);

  const sendMessage = useCallback(async () => {
    const text = chatInput.trim();
    if (!text || chatLoading) return;

    const userMsgCount = chatMessages.filter(m => m.role === 'user').length;
    if (userMsgCount >= 5) {
      setChatError("That's 5 pulls on this node. Click another node to keep exploring.");
      return;
    }

    if (text.length > 1000) {
      setChatError('Keep messages under 1000 characters.');
      return;
    }

    const nodeCtx = selected ? `The visitor is exploring: "${selected.title}" (${selected.phase})\nSummary: ${selected.summary}\nReasoning: ${selected.reasoning}\nConnections: ${selected.connections}\n\nTheir question:` : '';
    const isFirst = chatMessages.length === 0;
    const apiMsgs = chatMessages.map(m => ({ role: m.role, content: m.content }));
    apiMsgs.push({ role: 'user', content: isFirst ? `${nodeCtx}\n\n${text}` : text });

    setChatMessages(prev => [...prev, { role: 'user', content: text }]);
    setChatInput('');
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: apiMsgs, node: selected }) });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Request failed'); }
      const data = await res.json();
      setChatMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
    } catch (err) {
      setChatError(err.message);
    } finally { setChatLoading(false); }
  }, [chatInput, chatLoading, chatMessages, selected]);

  const handleKeyDown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } };

  return (
    <>
      <Window title="qord.visualizer" id="visualizer">
        <div className="exp-tabs">
          {views.map(v => <button key={v.key} className={`exp-tab ${view===v.key?'active':''}`} onClick={()=>setView(v.key)}>{v.label}</button>)}
        </div>
        <div className="exp-desc">{views.find(v=>v.key===view)?.desc}</div>
        <div className="exp-canvas">
          <div className="exp-label" style={{left:6}}>START</div>
          <div className="exp-label" style={{right:6}}>NOW</div>
          <svg ref={svgRef} width="100%" height={svgH} style={{display:'block'}}>
            {view==='surface' && (() => {
              const p = surfacePath(drawW, svgH);
              return <>
                <rect x={pad-5} y={p.startY-5} width={10} height={10} fill="#000" />
                <path d={p.d} fill="none" stroke="#000" strokeWidth={1.2} transform={`translate(${pad},0)`} />
                <rect x={pad+drawW-5} y={p.endY-5} width={10} height={10} fill="#000" />
              </>;
            })()}
            {view==='translated' && (() => {
              const p = translatedPath(drawW, svgH);
              return <>
                <rect x={pad-5} y={p.startY-5} width={10} height={10} fill="#000" />
                <path d={p.d} fill="none" stroke="#000" strokeWidth={1.2} transform={`translate(${pad},0)`} />
                <rect x={pad+drawW-5} y={p.endY-5} width={10} height={10} fill="#000" />
              </>;
            })()}
            {view==='qord' && <>
              <rect x={pad-5} y={svgH/2-5} width={10} height={10} fill="#000" />
              <path d={qordPath(drawW,svgH,nodes)} fill="none" stroke="#000" strokeWidth={1.5} opacity={0.25} transform={`translate(${pad},0)`} strokeLinecap="round" strokeLinejoin="round" />
              {nodes.map(n => <g key={n.id}><Shape type={(cats[n.cat] || cats.Evolution).shape} x={pad+n.x*drawW} y={nodeYMap[n.id]} size={16} active={selectedId===n.id} onClick={()=>setSelectedId(selectedId===n.id?null:n.id)} /></g>)}
              <rect x={pad+drawW-5} y={svgH/2-5} width={10} height={10} fill="#000" />
            </>}
          </svg>
        </div>

        {view==='surface' && <div className="exp-hint">Click <button className="exp-hint-link" onClick={()=>setView('qord')}>the qord</button> to see what&rsquo;s underneath.</div>}
        {view==='translated' && <div className="exp-hint">Closer. But the shapes, the decisions, the pivots, the risks, are smoothed out.</div>}

        {selected && view==='qord' && <>
          <div className="exp-detail">
            <div className="exp-detail-header">
              <MiniShape type={(cats[selected.cat] || cats.Evolution).shape} />
              <span className="exp-detail-cat">{(cats[selected.cat] || cats.Evolution).label}</span>
              <span className="exp-detail-phase">{selected.phase}</span>
              <span className="exp-detail-sig">{selected.sig==='H'?'HIGH':selected.sig==='L'?'LOW':'MED'}</span>
            </div>
            <div className="exp-detail-title">{selected.title}</div>
            <div className="exp-detail-summary">{selected.summary}</div>
            <div className="exp-detail-reasoning">{selected.reasoning}</div>
            {selected.connections && <div className="exp-detail-connections">{selected.connections}</div>}
          </div>

          <div className="exp-chat">
            <div className="exp-chat-header">
              <span className="exp-chat-label">go deeper</span>
              <span className="exp-chat-sub">pull on this moment. ask anything</span>
            </div>
            {chatMessages.length > 0 && <div className="exp-chat-messages" ref={chatContainerRef}>
              {chatMessages.map((msg,i) => <div key={i} className={`exp-chat-msg ${msg.role}`}><div className="exp-chat-msg-role">{msg.role==='user'?'you':'qord'}</div><div className="exp-chat-msg-text">{msg.content}</div></div>)}
              {chatLoading && <div className="exp-chat-msg assistant"><div className="exp-chat-msg-role">qord</div><div className="exp-chat-msg-text exp-chat-loading">pulling the qord...</div></div>}
              {chatError && <div className="exp-chat-error">{chatError}</div>}
            </div>}
            <div className="exp-chat-input-row">
              <textarea ref={inputRef} className="exp-chat-input" placeholder="What do you want to understand?" value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={handleKeyDown} rows={1} disabled={chatLoading} />
              <button className="exp-chat-send" onClick={sendMessage} disabled={chatLoading||!chatInput.trim()}>pull</button>
            </div>
          </div>
        </>}

        {view==='qord' && !selected && <div className="exp-legend">
          {Object.entries(activeCats).map(([key,c]) => <div key={key} className="exp-legend-item"><MiniShape type={c.shape} /><span>{c.label}</span></div>)}
        </div>}
      </Window>
    </>
  );
}
