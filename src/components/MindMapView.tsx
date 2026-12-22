import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Upload,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Undo2,
  Redo2,
  PanelLeft,
  PanelRight,
  GitBranch,
  Network,
  Orbit,
  ChevronRight,
  ChevronDown,
  Copy,
  MessageSquare,
  FilePlus2,
  X,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { AppState, MindMapDoc, MindMapNode } from '../types';
import { THEORY_COURSES } from '../data/syllabus';
import { buildBlankMindMap, buildMindMapFromCourse, buildMindMapFromUnit } from '../utils/storage';
import { aiGenerateMindMap } from '../utils/aiGenerators';

interface MindMapViewProps {
  state: AppState;
  preset?: { courseId: string; unitNumber?: number; topic?: string } | null;
  onClearPreset: () => void;
  onSaveMindMaps: (maps: MindMapDoc[]) => void;
  onAskTutor: (courseId: string, unitNumber: number, question: string) => void;
}

type LayoutMode = 'tree' | 'topdown' | 'radial';

const NODE_COLORS: Record<
  MindMapNode['color'],
  { border: string; bgDark: string; bgLight: string; stroke: string; swatch: string; label: string }
> = {
  neutral: {
    border: 'var(--border-strong)',
    bgDark: '#19191f',
    bgLight: '#ffffff',
    stroke: '#71717a',
    swatch: '#71717a',
    label: 'Neutral',
  },
  blue: {
    border: '#3b82f6',
    bgDark: '#141e30',
    bgLight: '#eff6ff',
    stroke: '#3b82f6',
    swatch: '#3b82f6',
    label: 'Blue',
  },
  green: {
    border: '#22c55e',
    bgDark: '#12221a',
    bgLight: '#f0fdf4',
    stroke: '#22c55e',
    swatch: '#22c55e',
    label: 'Green',
  },
  amber: {
    border: '#f59e0b',
    bgDark: '#261e11',
    bgLight: '#fffbeb',
    stroke: '#f59e0b',
    swatch: '#f59e0b',
    label: 'Amber',
  },
  red: {
    border: '#ef4444',
    bgDark: '#261416',
    bgLight: '#fef2f2',
    stroke: '#ef4444',
    swatch: '#ef4444',
    label: 'Red',
  },
  violet: {
    border: '#8b5cf6',
    bgDark: '#1e162e',
    bgLight: '#f5f3ff',
    stroke: '#8b5cf6',
    swatch: '#8b5cf6',
    label: 'Violet',
  },
};

function getNodeSize(node: MindMapNode, isRoot: boolean): { w: number; h: number } {
  const textLen = node.text.length;
  if (isRoot) return { w: Math.min(280, Math.max(190, textLen * 8.2 + 44)), h: 56 };
  if (node.shape === 'pill') return { w: Math.min(250, Math.max(120, textLen * 7.2 + 34)), h: 38 };
  return { w: Math.min(260, Math.max(150, textLen * 7.4 + 38)), h: 46 };
}

function getHiddenNodeIds(nodes: MindMapNode[]): Set<string> {
  const childrenMap = new Map<string, MindMapNode[]>();
  for (const n of nodes) {
    if (n.parentId) {
      const list = childrenMap.get(n.parentId) || [];
      list.push(n);
      childrenMap.set(n.parentId, list);
    }
  }
  const hidden = new Set<string>();
  const hideSubtree = (id: string) => {
    const kids = childrenMap.get(id) || [];
    for (const k of kids) {
      hidden.add(k.id);
      hideSubtree(k.id);
    }
  };
  for (const n of nodes) {
    if (n.collapsed && !hidden.has(n.id)) {
      hideSubtree(n.id);
    }
  }
  return hidden;
}

function applyAutoLayout(nodes: MindMapNode[], mode: LayoutMode): MindMapNode[] {
  if (nodes.length === 0) return nodes;
  const hidden = getHiddenNodeIds(nodes);
  const childrenMap = new Map<string, MindMapNode[]>();
  let root = nodes.find((n) => n.parentId === null) || nodes[0];

  for (const n of nodes) {
    if (n.parentId && !hidden.has(n.id)) {
      const list = childrenMap.get(n.parentId) || [];
      list.push(n);
      childrenMap.set(n.parentId, list);
    }
  }

  const posMap = new Map<string, { x: number; y: number }>();

  if (mode === 'tree') {
    const weights = new Map<string, number>();
    const computeWeight = (id: string): number => {
      const kids = childrenMap.get(id) || [];
      if (kids.length === 0) {
        weights.set(id, 1);
        return 1;
      }
      const sum = kids.reduce((acc, k) => acc + computeWeight(k.id), 0);
      weights.set(id, Math.max(1, sum));
      return Math.max(1, sum);
    };
    computeWeight(root.id);

    const vGap = 62;
    const hGap = 310;
    const place = (id: string, depth: number, yCenter: number) => {
      posMap.set(id, { x: depth * hGap, y: yCenter });
      const kids = childrenMap.get(id) || [];
      if (kids.length === 0) return;
      const totalW = kids.reduce((acc, k) => acc + (weights.get(k.id) || 1), 0);
      let cursorY = yCenter - (totalW * vGap) / 2;
      for (const k of kids) {
        const kw = weights.get(k.id) || 1;
        place(k.id, depth + 1, cursorY + (kw * vGap) / 2);
        cursorY += kw * vGap;
      }
    };
    place(root.id, 0, 0);
  } else if (mode === 'topdown') {
    const weights = new Map<string, number>();
    const computeWeight = (id: string): number => {
      const kids = childrenMap.get(id) || [];
      if (kids.length === 0) {
        weights.set(id, 1);
        return 1;
      }
      const sum = kids.reduce((acc, k) => acc + computeWeight(k.id), 0);
      weights.set(id, Math.max(1, sum));
      return Math.max(1, sum);
    };
    computeWeight(root.id);

    const hGap = 240;
    const vGap = 135;
    const place = (id: string, depth: number, xCenter: number) => {
      posMap.set(id, { x: xCenter, y: depth * vGap });
      const kids = childrenMap.get(id) || [];
      if (kids.length === 0) return;
      const totalW = kids.reduce((acc, k) => acc + (weights.get(k.id) || 1), 0);
      let cursorX = xCenter - (totalW * hGap) / 2;
      for (const k of kids) {
        const kw = weights.get(k.id) || 1;
        place(k.id, depth + 1, cursorX + (kw * hGap) / 2);
        cursorX += kw * hGap;
      }
    };
    place(root.id, 0, 0);
  } else {
    // Radial layout
    posMap.set(root.id, { x: 0, y: 0 });
    const level1 = childrenMap.get(root.id) || [];
    const r1 = 310;
    level1.forEach((n1, idx) => {
      const angle = (idx / Math.max(1, level1.length)) * Math.PI * 2 - Math.PI / 2;
      posMap.set(n1.id, { x: Math.cos(angle) * r1, y: Math.sin(angle) * r1 });

      const kids = childrenMap.get(n1.id) || [];
      const sector = (Math.PI * 2) / Math.max(1, level1.length);
      const r2 = 600;
      kids.forEach((k, kIdx) => {
        const spread = Math.min(sector * 0.85, kids.length * 0.16);
        const a2 =
          kids.length === 1
            ? angle
            : angle - spread / 2 + (kIdx / (kids.length - 1)) * spread;
        posMap.set(k.id, { x: Math.cos(a2) * r2, y: Math.sin(a2) * r2 });
      });
    });
  }

  return nodes.map((n) => {
    const p = posMap.get(n.id);
    return p ? { ...n, x: Math.round(p.x), y: Math.round(p.y) } : n;
  });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const MindMapView: React.FC<MindMapViewProps> = ({
  state,
  preset,
  onClearPreset,
  onSaveMindMaps,
  onAskTutor,
}) => {
  const [activeMapId, setActiveMapId] = useState<string>(state.mindMaps[0]?.id || '');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [showGenMenu, setShowGenMenu] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('tree');
  const [aiTopic, setAiTopic] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  // Viewport (pan + zoom)
  const [pan, setPan] = useState({ x: 180, y: 310 });
  const [zoom, setZoom] = useState(0.85);

  // Undo / Redo stacks for active map nodes
  const [undoStack, setUndoStack] = useState<MindMapNode[][]>([]);
  const [redoStack, setRedoStack] = useState<MindMapNode[][]>([]);

  // Dragging refs
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragState = useRef<{
    type: 'pan' | 'node';
    nodeId?: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
    snapshotNodes?: MindMapNode[];
  } | null>(null);

  const activeMap = useMemo(
    () => state.mindMaps.find((m) => m.id === activeMapId) || state.mindMaps[0],
    [state.mindMaps, activeMapId]
  );

  const isDark = state.settings.theme === 'dark';

  // Keep activeMapId valid
  useEffect(() => {
    if (!state.mindMaps.some((m) => m.id === activeMapId) && state.mindMaps[0]) {
      setActiveMapId(state.mindMaps[0].id);
    }
  }, [state.mindMaps, activeMapId]);

  // Fit view helper
  const fitView = useCallback((nodes: MindMapNode[]) => {
    const el = canvasRef.current;
    if (!el || nodes.length === 0) return;
    const hidden = getHiddenNodeIds(nodes);
    const visible = nodes.filter((n) => !hidden.has(n.id));
    if (visible.length === 0) return;

    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of visible) {
      const s = getNodeSize(n, n.parentId === null);
      minX = Math.min(minX, n.x - s.w / 2);
      maxX = Math.max(maxX, n.x + s.w / 2);
      minY = Math.min(minY, n.y - s.h / 2);
      maxY = Math.max(maxY, n.y + s.h / 2);
    }

    const rect = el.getBoundingClientRect();
    const pad = 80;
    const w = Math.max(200, maxX - minX + pad * 2);
    const h = Math.max(200, maxY - minY + pad * 2);
    const nextZoom = Math.min(1.25, Math.max(0.32, Math.min(rect.width / w, rect.height / h)));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - cx * nextZoom),
      y: Math.round(rect.height / 2 - cy * nextZoom),
    });
  }, []);

  // Auto-generate when triggered from Syllabus or Notes
  useEffect(() => {
    if (!preset) return;
    if (preset.topic) {
      aiGenerateMindMap({
        topic: preset.topic,
        courseId: preset.courseId || undefined,
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      }).then((res) => {
        const nextMaps = [res.doc, ...state.mindMaps];
        onSaveMindMaps(nextMaps);
        setActiveMapId(res.doc.id);
        setSelectedId(res.doc.nodes[0]?.id || null);
        setUndoStack([]);
        setRedoStack([]);
        setTimeout(() => fitView(res.doc.nodes), 60);
      });
      onClearPreset();
      return;
    }
    const doc = preset.unitNumber
      ? buildMindMapFromUnit(preset.courseId, preset.unitNumber)
      : buildMindMapFromCourse(preset.courseId);
    const nextMaps = [doc, ...state.mindMaps];
    onSaveMindMaps(nextMaps);
    setActiveMapId(doc.id);
    setSelectedId(doc.nodes[0]?.id || null);
    setUndoStack([]);
    setRedoStack([]);
    setTimeout(() => fitView(doc.nodes), 60);
    onClearPreset();
  }, [preset, state.mindMaps, state.settings.geminiApiKey, state.settings.geminiModel, onSaveMindMaps, onClearPreset, fitView]);

  // Initial fit once mounted
  useEffect(() => {
    if (activeMap) {
      const t = setTimeout(() => fitView(activeMap.nodes), 80);
      const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await aiGenerateMindMap({
        topic: aiTopic.trim(),
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      createNewMap(res.doc);
      setAiTopic('');
    } finally {
      setAiGenerating(false);
    }
  };

  return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMapId]);

  const updateActiveNodes = useCallback(
    (nextNodes: MindMapNode[], recordHistory = true) => {
      if (!activeMap) return;
      if (recordHistory) {
        setUndoStack((prev) => [...prev.slice(-30), activeMap.nodes]);
        setRedoStack([]);
      }
      const nextMaps = state.mindMaps.map((m) =>
        m.id === activeMap.id ? { ...m, nodes: nextNodes, updatedAt: Date.now() } : m
      );
      onSaveMindMaps(nextMaps);
    },
    [activeMap, state.mindMaps, onSaveMindMaps]
  );

  const handleUndo = useCallback(() => {
    if (!activeMap || undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, activeMap.nodes]);
    const nextMaps = state.mindMaps.map((m) =>
      m.id === activeMap.id ? { ...m, nodes: prev, updatedAt: Date.now() } : m
    );
    onSaveMindMaps(nextMaps);
  }, [activeMap, undoStack, state.mindMaps, onSaveMindMaps]);

  const handleRedo = useCallback(() => {
    if (!activeMap || redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, activeMap.nodes]);
    const nextMaps = state.mindMaps.map((m) =>
      m.id === activeMap.id ? { ...m, nodes: next, updatedAt: Date.now() } : m
    );
    onSaveMindMaps(nextMaps);
  }, [activeMap, redoStack, state.mindMaps, onSaveMindMaps]);

  const addChildNode = useCallback(
    (parentId?: string) => {
      if (!activeMap) return;
      const targetId =
        parentId || selectedId || activeMap.nodes.find((n) => n.parentId === null)?.id;
      if (!targetId) return;
      const parent = activeMap.nodes.find((n) => n.id === targetId);
      if (!parent) return;

      const siblings = activeMap.nodes.filter((n) => n.parentId === parent.id);
      const id = `n-${Date.now()}-${Math.floor(Math.random() * 999)}`;
      const offsetY = siblings.length === 0 ? 0 : (siblings.length % 2 === 0 ? -1 : 1) * Math.ceil(siblings.length / 2) * 68;
      const newNode: MindMapNode = {
        id,
        text: 'New idea',
        x: parent.x + 280,
        y: parent.y + offsetY,
        parentId: parent.id,
        color: parent.parentId === null ? 'blue' : 'neutral',
        shape: parent.parentId === null ? 'card' : 'pill',
      };

      const nextNodes = activeMap.nodes.map((n) =>
        n.id === parent.id ? { ...n, collapsed: false } : n
      );
      nextNodes.push(newNode);
      updateActiveNodes(nextNodes);
      setSelectedId(id);
      setEditingId(id);
      setEditDraft('New idea');
    },
    [activeMap, selectedId, updateActiveNodes]
  );

  const addSiblingNode = useCallback(() => {
    if (!activeMap || !selectedId) return;
    const node = activeMap.nodes.find((n) => n.id === selectedId);
    if (!node || !node.parentId) return;
    addChildNode(node.parentId);
  }, [activeMap, selectedId, addChildNode]);

  const deleteNodeSubtree = useCallback(
    (nodeId?: string) => {
      if (!activeMap) return;
      const targetId = nodeId || selectedId;
      if (!targetId) return;
      const target = activeMap.nodes.find((n) => n.id === targetId);
      if (!target || target.parentId === null) return; // protect root

      const toRemove = new Set<string>([targetId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const n of activeMap.nodes) {
          if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
            toRemove.add(n.id);
            changed = true;
          }
        }
      }
      const next = activeMap.nodes.filter((n) => !toRemove.has(n.id));
      updateActiveNodes(next);
      setSelectedId(target.parentId);
    },
    [activeMap, selectedId, updateActiveNodes]
  );

  const updateSingleNode = (nodeId: string, partial: Partial<MindMapNode>) => {
    if (!activeMap) return;
    updateActiveNodes(
      activeMap.nodes.map((n) => (n.id === nodeId ? { ...n, ...partial } : n))
    );
  };

  const commitInlineEdit = () => {
    if (!editingId) return;
    const clean = editDraft.trim() || 'Untitled';
    updateSingleNode(editingId, { text: clean });
    setEditingId(null);
  };

  const handleApplyLayout = (mode: LayoutMode) => {
    if (!activeMap) return;
    setLayoutMode(mode);
    const laidOut = applyAutoLayout(activeMap.nodes, mode);
    updateActiveNodes(laidOut);
    setTimeout(() => fitView(laidOut), 40);
  };

  // Keyboard shortcuts on canvas
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inInput =
        e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (editingId) {
        if (e.key === 'Escape') setEditingId(null);
        return;
      }
      if (inInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Tab' && selectedId) {
        e.preventDefault();
        addChildNode(selectedId);
      } else if (e.key === 'Enter' && selectedId) {
        e.preventDefault();
        addSiblingNode();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteNodeSubtree(selectedId);
      } else if (e.key === 'F2' && selectedId && activeMap) {
        const node = activeMap.nodes.find((n) => n.id === selectedId);
        if (node) {
          setEditingId(node.id);
          setEditDraft(node.text);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await aiGenerateMindMap({
        topic: aiTopic.trim(),
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      createNewMap(res.doc);
      setAiTopic('');
    } finally {
      setAiGenerating(false);
    }
  };

  return () => window.removeEventListener('keydown', onKey);
  }, [editingId, selectedId, activeMap, handleUndo, handleRedo, addChildNode, addSiblingNode, deleteNodeSubtree]);

  // Pointer drag handling
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).dataset.canvasBg !== 'true') return;
    setShowGenMenu(false);
    setShowExportMenu(false);
    setSelectedId(null);
    dragState.current = {
      type: 'pan',
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: MindMapNode) => {
    e.stopPropagation();
    if (editingId === node.id) return;
    setSelectedId(node.id);
    if (!activeMap) return;
    dragState.current = {
      type: 'node',
      nodeId: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
      snapshotNodes: activeMap.nodes,
    };
    (canvasRef.current as HTMLDivElement | null)?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragState.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;

    if (d.type === 'pan') {
      setPan({ x: d.origX + dx, y: d.origY + dy });
    } else if (d.type === 'node' && d.nodeId && activeMap) {
      const wx = Math.round(d.origX + dx / zoom);
      const wy = Math.round(d.origY + dy / zoom);
      const nextMaps = state.mindMaps.map((m) =>
        m.id === activeMap.id
          ? {
              ...m,
              nodes: m.nodes.map((n) => (n.id === d.nodeId ? { ...n, x: wx, y: wy } : n)),
            }
          : m
      );
      onSaveMindMaps(nextMaps);
    }
  };

  const handlePointerUp = () => {
    const d = dragState.current;
    if (d?.type === 'node' && d.moved && d.snapshotNodes) {
      setUndoStack((prev) => [...prev.slice(-30), d.snapshotNodes!]);
      setRedoStack([]);
    }
    dragState.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    const nextZoom = Math.min(2.0, Math.max(0.28, zoom * factor));
    const worldX = (mx - pan.x) / zoom;
    const worldY = (my - pan.y) / zoom;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({
      x: Math.round(mx - worldX * nextZoom),
      y: Math.round(my - worldY * nextZoom),
    });
  };

  // Build crisp SVG string for real SVG/PNG export
  const buildExportSVG = (): string => {
    if (!activeMap) return '';
    const hidden = getHiddenNodeIds(activeMap.nodes);
    const visible = activeMap.nodes.filter((n) => !hidden.has(n.id));
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const n of visible) {
      const s = getNodeSize(n, n.parentId === null);
      minX = Math.min(minX, n.x - s.w / 2);
      maxX = Math.max(maxX, n.x + s.w / 2);
      minY = Math.min(minY, n.y - s.h / 2);
      maxY = Math.max(maxY, n.y + s.h / 2);
    }
    const pad = 48;
    const width = Math.max(400, maxX - minX + pad * 2);
    const height = Math.max(300, maxY - minY + pad * 2);
    const offX = -minX + pad;
    const offY = -minY + pad;

    const bg = isDark ? '#0d0d0f' : '#ffffff';
    const textCol = isDark ? '#ececef' : '#18181b';

    const edgesSvg = visible
      .filter((n) => n.parentId)
      .map((n) => {
        const p = visible.find((x) => x.id === n.parentId);
        if (!p) return '';
        const col = NODE_COLORS[n.color === 'neutral' ? p.color : n.color].stroke;
        const x1 = p.x + offX;
        const y1 = p.y + offY;
        const x2 = n.x + offX;
        const y2 = n.y + offY;
        const cx = (x1 + x2) / 2;
        return `<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${col}" stroke-opacity="0.55" stroke-width="2" />`;
      })
      .join('\n');

    const nodesSvg = visible
      .map((n) => {
        const s = getNodeSize(n, n.parentId === null);
        const palette = NODE_COLORS[n.color];
        const rx = n.shape === 'pill' ? s.h / 2 : 8;
        const fill = isDark ? palette.bgDark : palette.bgLight;
        const stroke = n.color === 'neutral' ? (isDark ? '#3f3f46' : '#d4d4d8') : palette.stroke;
        const x = n.x + offX - s.w / 2;
        const y = n.y + offY - s.h / 2;
        const label = escapeXml(n.text.length > 34 ? n.text.slice(0, 32) + '…' : n.text);
        return `<g>
  <rect x="${x}" y="${y}" width="${s.w}" height="${s.h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${n.parentId === null ? 2 : 1.25}" />
  <text x="${n.x + offX}" y="${n.y + offY + 4}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="${n.parentId === null ? 14 : 12}" font-weight="${n.parentId === null ? 700 : 500}" fill="${textCol}">${label}</text>
</g>`;
      })
      .join('\n');

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="${bg}" />
  ${edgesSvg}
  ${nodesSvg}
</svg>`;
  };

  const handleExportSVG = () => {
    if (!activeMap) return;
    const svg = buildExportSVG();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMap.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const handleExportPNG = () => {
    if (!activeMap) return;
    const svg = buildExportSVG();
    const img = new Image();
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const scale = 2;
      const canvas = document.createElement('canvas');
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${activeMap.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
    setShowExportMenu(false);
  };

  const handleExportJSON = () => {
    if (!activeMap) return;
    const blob = new Blob([JSON.stringify(activeMap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeMap.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MindMapDoc;
        if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
          const imported: MindMapDoc = {
            ...parsed,
            id: `mm-${Date.now()}`,
            updatedAt: Date.now(),
          };
          onSaveMindMaps([imported, ...state.mindMaps]);
          setActiveMapId(imported.id);
          setTimeout(() => fitView(imported.nodes), 60);
        }
      } catch {
        // invalid json
      }
    };
    reader.readAsText(file);
  };

  const hiddenIds = useMemo(
    () => (activeMap ? getHiddenNodeIds(activeMap.nodes) : new Set<string>()),
    [activeMap]
  );

  const visibleNodes = useMemo(
    () => (activeMap ? activeMap.nodes.filter((n) => !hiddenIds.has(n.id)) : []),
    [activeMap, hiddenIds]
  );

  const childCounts = useMemo(() => {
    const counts = new Map<string, number>();
    if (!activeMap) return counts;
    for (const n of activeMap.nodes) {
      if (n.parentId) counts.set(n.parentId, (counts.get(n.parentId) || 0) + 1);
    }
    return counts;
  }, [activeMap]);

  const selectedNode = useMemo(
    () => activeMap?.nodes.find((n) => n.id === selectedId) || null,
    [activeMap, selectedId]
  );

  const createNewMap = (doc: MindMapDoc) => {
    onSaveMindMaps([doc, ...state.mindMaps]);
    setActiveMapId(doc.id);
    setSelectedId(doc.nodes[0]?.id || null);
    setUndoStack([]);
    setRedoStack([]);
    setShowGenMenu(false);
    setTimeout(() => fitView(doc.nodes), 60);
  };

  const deleteMap = (id: string) => {
    if (state.mindMaps.length <= 1) return;
    const next = state.mindMaps.filter((m) => m.id !== id);
    onSaveMindMaps(next);
    if (activeMapId === id) setActiveMapId(next[0].id);
  };

  const duplicateMap = (doc: MindMapDoc) => {
    const copy: MindMapDoc = {
      ...doc,
      id: `mm-${Date.now()}`,
      title: `${doc.title} (Copy)`,
      updatedAt: Date.now(),
      nodes: doc.nodes.map((n) => ({ ...n })),
    };
    onSaveMindMaps([copy, ...state.mindMaps]);
    setActiveMapId(copy.id);
  };

  const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await aiGenerateMindMap({
        topic: aiTopic.trim(),
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      createNewMap(res.doc);
      setAiTopic('');
    } finally {
      setAiGenerating(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] lg:h-[calc(100vh-2.5rem)] flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] animate-fade-up">
      {/* Top Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3 py-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setShowLeftPanel((v) => !v)}
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            title="Toggle maps list"
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>

          {activeMap && (
            <input
              value={activeMap.title}
              onChange={(e) => {
                const next = state.mindMaps.map((m) =>
                  m.id === activeMap.id ? { ...m, title: e.target.value, updatedAt: Date.now() } : m
                );
                onSaveMindMaps(next);
              }}
              className="w-40 sm:w-56 truncate rounded-md bg-transparent px-1.5 py-1 text-sm font-semibold text-[var(--text-primary)] outline-none focus:bg-[var(--bg-elevated)]"
            />
          )}

          <div className="hidden md:flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] p-0.5">
            <button
              onClick={() => handleApplyLayout('tree')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                layoutMode === 'tree'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Horizontal Tree Layout"
            >
              <GitBranch className="h-3 w-3" /> Tree
            </button>
            <button
              onClick={() => handleApplyLayout('topdown')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                layoutMode === 'topdown'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Top-Down Hierarchy"
            >
              <Network className="h-3 w-3" /> Top-Down
            </button>
            <button
              onClick={() => handleApplyLayout('radial')}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium cursor-pointer ${
                layoutMode === 'radial'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Radial Mind Map"
            >
              <Orbit className="h-3 w-3" /> Radial
            </button>
          </div>
        </div>

        {/* Center/Right Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => addChildNode()}
            className="inline-flex items-center gap-1 rounded-md btn-primary px-2.5 py-1.5 text-xs font-medium cursor-pointer"
            title="Add child node (Tab)"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Node</span>
          </button>

          <button
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35 cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35 cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)]">
            <button
              onClick={() => setZoom((z) => Math.max(0.28, Number((z - 0.1).toFixed(2))))}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-11 text-center font-mono-num text-[11px] text-[var(--text-secondary)]">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.1).toFixed(2))))}
              className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => activeMap && fitView(activeMap.nodes)}
              className="border-l border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Fit to screen"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Export dropdown */}
          <div className="relative">
            <button
              onClick={() => {
                setShowExportMenu((v) => !v);
                setShowGenMenu(false);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </button>
            {showExportMenu && (
              <div className="absolute right-0 top-9 z-30 w-40 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] p-1 shadow-xl">
                <button
                  onClick={handleExportPNG}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  PNG Image <span className="text-[10px] text-[var(--text-muted)]">2x</span>
                </button>
                <button
                  onClick={handleExportSVG}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  SVG Vector
                </button>
                <button
                  onClick={handleExportJSON}
                  className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  JSON Source
                </button>
                <div className="my-1 border-t border-[var(--border-subtle)]" />
                <button
                  onClick={() => {
                    setShowExportMenu(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-1.5 rounded px-2.5 py-1.5 text-left text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Upload className="h-3 w-3" /> Import JSON
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJSON}
              className="hidden"
            />
          </div>

          <button
            onClick={() => setShowRightPanel((v) => !v)}
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            title="Toggle inspector"
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left Maps Sidebar */}
        {showLeftPanel && (
          <div className="hidden sm:flex w-56 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-2.5">
            {/* AI Topic Generator */}
            <form onSubmit={handleAiCreate} className="mb-2 flex gap-1">
              <input
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="AI map topic…"
                className="min-w-0 flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                disabled={aiGenerating || !aiTopic.trim()}
                title="AI Generate Mind Map"
                className="inline-flex items-center justify-center rounded-md btn-primary px-2 py-1 disabled:opacity-40 cursor-pointer"
              >
                {aiGenerating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              </button>
            </form>

            <div className="mb-2 flex gap-1.5">
              <button
                onClick={() => createNewMap(buildBlankMindMap('Untitled Map'))}
                className="flex flex-1 items-center justify-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <FilePlus2 className="h-3.5 w-3.5" /> Blank
              </button>
              <div className="relative flex-1">
                <button
                  onClick={() => {
                    setShowGenMenu((v) => !v);
                    setShowExportMenu(false);
                  }}
                  className="flex w-full items-center justify-center gap-1 rounded-md btn-primary px-2 py-1.5 text-xs font-medium cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Syllabus
                </button>
                {showGenMenu && (
                  <div className="absolute left-0 top-9 z-30 w-52 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] p-1 shadow-xl">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Generate from course
                    </div>
                    {THEORY_COURSES.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => createNewMap(buildMindMapFromCourse(c.id))}
                        className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                      >
                        <span className="truncate">{c.shortTitle}</span>
                        <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          {c.code}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-1.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Saved Maps ({state.mindMaps.length})
            </div>

            <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
              {state.mindMaps.map((m) => {
                const isActive = m.id === activeMap?.id;
                const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await aiGenerateMindMap({
        topic: aiTopic.trim(),
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      createNewMap(res.doc);
      setAiTopic('');
    } finally {
      setAiGenerating(false);
    }
  };

  return (
                  <div
                    key={m.id}
                    onClick={() => {
                      setActiveMapId(m.id);
                      setSelectedId(null);
                      setUndoStack([]);
                      setRedoStack([]);
                    }}
                    className={`group flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-xs cursor-pointer transition ${
                      isActive
                        ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)] font-medium'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate">{m.title}</div>
                      <div className="font-mono-num text-[10px] text-[var(--text-muted)]">
                        {m.nodes.length} nodes
                      </div>
                    </div>
                    <div className="hidden group-hover:flex items-center gap-0.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateMap(m);
                        }}
                        className="rounded p-1 hover:bg-black/15 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        title="Duplicate"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      {state.mindMaps.length > 1 && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteMap(m.id);
                          }}
                          className="rounded p-1 hover:bg-rose-500/20 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Subtle shortcut legend */}
            <div className="mt-2 border-t border-[var(--border-subtle)] pt-2 text-[10px] leading-relaxed text-[var(--text-muted)] space-y-0.5">
              <div><kbd className="font-mono-num text-[var(--text-secondary)]">Tab</kbd> Add child</div>
              <div><kbd className="font-mono-num text-[var(--text-secondary)]">Enter</kbd> Add sibling</div>
              <div><kbd className="font-mono-num text-[var(--text-secondary)]">Dbl-Click</kbd> Edit text</div>
              <div><kbd className="font-mono-num text-[var(--text-secondary)]">Wheel</kbd> Zoom • Drag canvas</div>
            </div>
          </div>
        )}

        {/* Main Interactive Infinite Canvas */}
        <div
          ref={canvasRef}
          data-canvas-bg="true"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
          className="relative flex-1 overflow-hidden cursor-grab active:cursor-grabbing select-none"
          style={{
            backgroundColor: 'var(--bg-base)',
            backgroundImage: 'radial-gradient(var(--dot-color) 1.25px, transparent 1.25px)',
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          {/* World Transform Layer */}
          <div
            data-canvas-bg="true"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
              position: 'absolute',
              left: 0,
              top: 0,
            }}
          >
            {/* SVG Edges Layer */}
            <svg
              style={{
                position: 'absolute',
                left: -4000,
                top: -4000,
                width: 8000,
                height: 8000,
                pointerEvents: 'none',
                overflow: 'visible',
              }}
            >
              {visibleNodes.map((node) => {
                if (!node.parentId) return null;
                const parent = visibleNodes.find((n) => n.id === node.parentId);
                if (!parent) return null;
                const col =
                  NODE_COLORS[node.color === 'neutral' ? parent.color : node.color].stroke;
                const x1 = parent.x + 4000;
                const y1 = parent.y + 4000;
                const x2 = node.x + 4000;
                const y2 = node.y + 4000;

                let d = '';
                if (layoutMode === 'topdown') {
                  const cy = (y1 + y2) / 2;
                  d = `M ${x1} ${y1} C ${x1} ${cy}, ${x2} ${cy}, ${x2} ${y2}`;
                } else {
                  const cx = (x1 + x2) / 2;
                  d = `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`;
                }

                const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await aiGenerateMindMap({
        topic: aiTopic.trim(),
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      createNewMap(res.doc);
      setAiTopic('');
    } finally {
      setAiGenerating(false);
    }
  };

  return (
                  <path
                    key={`edge-${parent.id}-${node.id}`}
                    d={d}
                    fill="none"
                    stroke={col}
                    strokeOpacity={0.55}
                    strokeWidth={node.parentId && parent.parentId === null ? 2.2 : 1.6}
                  />
                );
              })}
            </svg>

            {/* Nodes Layer */}
            {visibleNodes.map((node) => {
              const isRoot = node.parentId === null;
              const isSelected = selectedId === node.id;
              const isEditing = editingId === node.id;
              const palette = NODE_COLORS[node.color];
              const size = getNodeSize(node, isRoot);
              const kidCount = childCounts.get(node.id) || 0;

              const handleAiCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiGenerating) return;
    setAiGenerating(true);
    try {
      const res = await aiGenerateMindMap({
        topic: aiTopic.trim(),
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      createNewMap(res.doc);
      setAiTopic('');
    } finally {
      setAiGenerating(false);
    }
  };

  return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditingId(node.id);
                    setEditDraft(node.text);
                  }}
                  style={{
                    position: 'absolute',
                    left: node.x - size.w / 2,
                    top: node.y - size.h / 2,
                    width: size.w,
                    minHeight: size.h,
                    backgroundColor:
                      node.shape === 'outline'
                        ? 'var(--bg-base)'
                        : isDark
                        ? palette.bgDark
                        : palette.bgLight,
                    borderColor: isSelected ? 'var(--accent-primary)' : palette.border,
                    borderWidth: isSelected ? 2 : isRoot ? 1.5 : 1,
                    borderStyle: 'solid',
                    borderRadius: node.shape === 'pill' ? 999 : 8,
                    boxShadow: isSelected
                      ? '0 0 0 3px var(--accent-primary-soft)'
                      : '0 2px 6px rgba(0,0,0,0.16)',
                  }}
                  className="group flex items-center justify-center px-3 py-2 text-center cursor-move transition-shadow"
                >
                  {isEditing ? (
                    <input
                      autoFocus
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onBlur={commitInlineEdit}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitInlineEdit();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="w-full bg-transparent text-center text-xs font-medium text-[var(--text-primary)] outline-none"
                    />
                  ) : (
                    <span
                      className={`leading-snug text-[var(--text-primary)] ${
                        isRoot ? 'text-sm font-bold' : 'text-xs font-medium'
                      }`}
                    >
                      {node.text}
                    </span>
                  )}

                  {/* Quick '+' child trigger on hover/select */}
                  {!isEditing && (
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        addChildNode(node.id);
                      }}
                      title="Add child node"
                      className="absolute -right-2.5 top-1/2 -translate-y-1/2 hidden group-hover:flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  )}

                  {/* Collapse/Expand toggle for parent nodes */}
                  {kidCount > 0 && !isRoot && (
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        updateSingleNode(node.id, { collapsed: !node.collapsed });
                      }}
                      title={node.collapsed ? 'Expand branch' : 'Collapse branch'}
                      className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-1.5 py-0.5 font-mono-num text-[9px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {node.collapsed ? (
                        <>
                          <ChevronRight className="h-2.5 w-2.5" />
                          {kidCount}
                        </>
                      ) : (
                        <ChevronDown className="h-2.5 w-2.5" />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Empty state subtle hint pill */}
          <div className="pointer-events-none absolute bottom-3 left-3 rounded-md border border-[var(--border-subtle)] bg-[var(--glass-bg)] px-2.5 py-1 text-[10px] text-[var(--text-muted)]">
            {visibleNodes.length} visible nodes • Drag background to pan
          </div>
        </div>

        {/* Right Node Inspector */}
        {showRightPanel && (
          <div className="hidden xl:flex w-64 shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3.5 overflow-y-auto">
            {!selectedNode ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[var(--text-muted)] px-2">
                <Network className="h-7 w-7 mb-2 opacity-40" />
                <p className="font-medium text-[var(--text-secondary)]">No node selected</p>
                <p className="mt-1">Click any node to edit its text, color, shape, notes, or branch structure.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Inspector
                  </span>
                  <button
                    onClick={() => setSelectedId(null)}
                    className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                  Label
                  <input
                    value={selectedNode.text}
                    onChange={(e) => updateSingleNode(selectedNode.id, { text: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </label>

                <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                  Notes
                  <textarea
                    value={selectedNode.note || ''}
                    onChange={(e) => updateSingleNode(selectedNode.id, { note: e.target.value })}
                    rows={4}
                    placeholder="Key definitions, formulas, exam reminders..."
                    className="mt-1 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                  />
                </label>

                <div>
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Color</span>
                  <div className="mt-1.5 flex gap-2">
                    {(Object.keys(NODE_COLORS) as MindMapNode['color'][]).map((cKey) => (
                      <button
                        key={cKey}
                        onClick={() => updateSingleNode(selectedNode.id, { color: cKey })}
                        title={NODE_COLORS[cKey].label}
                        className={`h-6 w-6 rounded-full border-2 transition cursor-pointer ${
                          selectedNode.color === cKey
                            ? 'scale-110 border-[var(--text-primary)]'
                            : 'border-transparent'
                        }`}
                        style={{ backgroundColor: NODE_COLORS[cKey].swatch }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">Shape</span>
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                    {(['card', 'pill', 'outline'] as MindMapNode['shape'][]).map((sh) => (
                      <button
                        key={sh}
                        onClick={() => updateSingleNode(selectedNode.id, { shape: sh })}
                        className={`rounded-md border px-2 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                          selectedNode.shape === sh
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                            : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {sh}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    onClick={() => addChildNode(selectedNode.id)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-md btn-primary py-1.5 text-xs font-medium cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Child Node
                  </button>
                  {activeMap?.courseId && (
                    <button
                      onClick={() => onAskTutor(activeMap.courseId!, 1, selectedNode.text)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Explain in Tutor
                    </button>
                  )}
                  {selectedNode.parentId !== null && (
                    <button
                      onClick={() => deleteNodeSubtree(selectedNode.id)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-md border border-rose-500/25 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete Subtree
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
