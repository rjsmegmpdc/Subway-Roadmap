import React, { useState, useMemo, useRef, useLayoutEffect, useEffect } from 'react';
import { Plus, X, Calendar, Settings, Trash2, Moon, Sun, Monitor, ChevronRight, AlertCircle, Check, X as XIcon, Info, Clock, Tag, Save, AlignVerticalSpaceAround } from 'lucide-react';

// --- Shape Components (Visuals) ---
const ShapeComponents = {
  Circle: ({ cx, cy, color, active, dimmed }) => (
    <circle cx={cx} cy={cy} r={active ? 14 : 10} fill={color} stroke="currentColor" strokeWidth="2" className={`transition-all ${dimmed ? 'opacity-20' : 'opacity-100'}`} />
  ),
  SmallCircle: ({ cx, cy, color, active, dimmed }) => (
    <circle cx={cx} cy={cy} r={active ? 9 : 6} fill={color} stroke="currentColor" strokeWidth="2" className={`transition-all ${dimmed ? 'opacity-20' : 'opacity-100'}`} />
  ),
  Diamond: ({ cx, cy, color, active, dimmed }) => {
    const s = active ? 12 : 8;
    return (
      <rect x={cx - s} y={cy - s} width={s * 2} height={s * 2} fill={color} stroke="currentColor" strokeWidth="2" transform={`rotate(45 ${cx} ${cy})`} className={`transition-all ${dimmed ? 'opacity-20' : 'opacity-100'}`} />
    );
  },
  Square: ({ cx, cy, color, active, dimmed }) => {
    const s = active ? 10 : 8;
    return (
      <rect x={cx - s} y={cy - s} width={s * 2} height={s * 2} fill={color} stroke="currentColor" strokeWidth="2" className={`transition-all ${dimmed ? 'opacity-20' : 'opacity-100'}`} />
    );
  },
  Person: ({ cx, cy, color, active, dimmed }) => {
    const s = active ? 12 : 9;
    return (
      <g transform={`translate(${cx - s}, ${cy - s}) scale(${s/12})`} className={`transition-all ${dimmed ? 'opacity-20' : 'opacity-100'}`}>
        <path d="M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 12c-5.33 0-10 3.67-10 9h20c0-5.33-4.67-9-10-9z" fill={color} stroke="currentColor" strokeWidth="2" />
      </g>
    );
  },
  Star: ({ cx, cy, color, active, dimmed }) => {
    const points = "12,2 15,9 22,9 17,14 19,21 12,17 5,21 7,14 2,9 9,9"; 
    const s = active ? 1.3 : 1.0;
    return (
      <g transform={`translate(${cx}, ${cy}) scale(${s}) translate(-12, -12)`} className={`transition-all ${dimmed ? 'opacity-20' : 'opacity-100'}`}>
         <polygon points={points} fill={color} stroke="currentColor" strokeWidth="2" />
      </g>
    );
  }
};

// --- Constants ---
const CONFIG = {
  TRACK_HEIGHT: 70,
  LANE_OFFSET: 40,
  PX_PER_DAY: 6,
  PADDING_X: 100,
  CURVE_INTENSITY: 60,
  BUFFER_MONTHS: 6,
};

// --- Initial Data ---
const INITIAL_STATION_TYPES = [
  { id: 'majorMilestone', label: 'Major Milestone', shape: 'Circle' },
  { id: 'minorMilestone', label: 'Minor Milestone', shape: 'SmallCircle' },
  { id: 'issueResolution', label: 'Resolution', shape: 'Diamond' },
  { id: 'workEnvironment', label: 'Environment', shape: 'Square' },
  { id: 'humanEvent', label: 'Team', shape: 'Person' },
  { id: 'companyEvent', label: 'Company', shape: 'Star' },
];

const INITIAL_DATA = [
  {
    id: 'os-lifecycle',
    categoryLabel: 'OS Lifecycle',
    color: '#3b82f6', // Blue
    lanes: [
      {
        id: 'ln-win-current',
        type: 'trunk',
        mergeDate: null,
        label: 'Windows 11 Roadmap',
        stops: [
           { id: 'evt-win11-25h2', startDate: '2025-10-15', labelTop: '25H2 General Availability', type: 'majorMilestone', description: 'Broad deployment of the 2025 feature update' },
           { id: 'evt-win12-preview', startDate: '2026-03-01', labelBottom: 'Win 12 Preview Pilot', type: 'minorMilestone', description: 'Technical preview for engineering ring' }
        ]
      },
      {
        id: 'ln-macos',
        type: 'sublane',
        mergeDate: '2026-06-01',
        label: 'macOS Program',
        stops: [
           { id: 'evt-macos-sequoia', startDate: '2025-09-20', labelTop: 'macOS 16 Support', type: 'minorMilestone', description: 'Day 0 support for new Apple OS' }
        ]
      }
    ]
  },
  {
    id: 'euc',
    categoryLabel: 'EUC',
    color: '#8b5cf6', // Violet
    lanes: [
      {
        id: 'ln-modern-mgmt',
        type: 'trunk',
        mergeDate: null,
        label: 'Device Management',
        stops: [
          { id: 'evt-autopilot-v2', startDate: '2025-08-01', endDate: '2025-09-30', labelTop: 'Autopilot 2.0 Migration', type: 'workEnvironment', description: 'Migration to device-based Autopilot profiles' },
          { id: 'evt-hardware-refresh', startDate: '2026-02-01', endDate: '2026-04-30', labelBottom: 'Global Laptop Refresh', type: 'majorMilestone', description: 'Replacing Gen 9 fleets with AI-PC capable hardware' }
        ]
      }
    ]
  },
  {
    id: 'identity',
    categoryLabel: 'Identity',
    color: '#06b6d4', // Cyan
    lanes: [
      {
        id: 'ln-auth',
        type: 'trunk',
        mergeDate: null,
        label: 'Zero Trust Access',
        stops: [
           { id: 'evt-passkey', startDate: '2026-01-15', labelTop: 'Passwordless Default', type: 'majorMilestone', description: 'Password entry removal for 90% of staff' }
        ]
      },
      {
        id: 'ln-iga',
        type: 'sublane',
        mergeDate: '2025-11-30',
        label: 'Governance',
        stops: [
           { id: 'evt-access-review', startDate: '2025-10-01', endDate: '2025-10-31', labelBottom: 'Q4 Access Review', type: 'issueResolution', description: 'Automated recertification of admin privileges' }
        ]
      }
    ]
  },
  {
    id: 'virtual-desktop',
    categoryLabel: 'Virtual Desktop',
    color: '#ec4899', // Pink
    lanes: [
       {
         id: 'ln-w365-future',
         type: 'trunk',
         mergeDate: null,
         label: 'Cloud PC',
         stops: [
            { id: 'evt-w365-offline', startDate: '2025-12-01', labelTop: 'Offline Mode Beta', type: 'minorMilestone', description: 'Testing offline capabilities for traveling sales staff' },
            { id: 'evt-gpu-sku', startDate: '2026-02-15', labelBottom: 'GPU SKU Rollout', type: 'workEnvironment', description: 'High-performance instances for CAD users' }
         ]
       }
    ]
  },
  {
    id: 'security',
    categoryLabel: 'Security',
    color: '#ef4444', // Red
    lanes: [
      {
        id: 'ln-soc',
        type: 'trunk',
        mergeDate: null,
        label: 'SecOps',
        stops: [
           { id: 'evt-copilot-security', startDate: '2025-07-01', labelTop: 'Security Copilot Live', type: 'majorMilestone', description: 'AI-driven incident response enabled for SOC' },
           { id: 'evt-dlp-refresh', startDate: '2026-03-01', endDate: '2026-03-31', labelBottom: 'DLP Policy Review', type: 'issueResolution', description: 'Annual update of sensitivity labels and exfiltration rules' }
        ]
      }
    ]
  },
  {
    id: 'ai',
    categoryLabel: 'AI Innovation',
    color: '#10b981', // Emerald
    lanes: [
      {
        id: 'ln-agents',
        type: 'trunk',
        mergeDate: null,
        label: 'Agentic AI',
        stops: [
           { id: 'evt-agent-hr', startDate: '2025-11-01', endDate: '2025-12-15', labelTop: 'HR Agent Pilot', type: 'minorMilestone', description: 'Autonomous agent for leave and benefits Q&A' },
           { id: 'evt-agent-finance', startDate: '2026-01-20', labelBottom: 'Finance Recon Agent', type: 'minorMilestone', description: 'Automated invoice reconciliation bot' }
        ]
      },
      {
        id: 'ln-infra-ai',
        type: 'sublane',
        mergeDate: '2026-05-01',
        label: 'Infrastructure',
        stops: [
           { id: 'evt-local-llm', startDate: '2026-02-01', labelTop: 'On-Prem LLM POC', type: 'workEnvironment', description: 'Testing SLMs on edge devices for latency sensitive apps' }
        ]
      }
    ]
  },
  {
    id: 'org-people',
    categoryLabel: 'Org & People',
    color: '#64748b', // Slate
    lanes: [
      {
        id: 'ln-calendar',
        type: 'trunk',
        mergeDate: null,
        label: 'Key Dates',
        stops: [
           { id: 'evt-freeze-25', startDate: '2025-12-15', endDate: '2026-01-05', labelTop: 'Holiday Change Freeze', type: 'companyEvent', description: 'Strict production freeze. Emergency changes only.' },
           { id: 'evt-kickoff-26', startDate: '2026-02-10', labelBottom: 'FY26 KO', type: 'companyEvent', description: 'Global All-Hands and Strategy Reset' }
        ]
      }
    ]
  }
];

// --- Helpers ---
const parseDate = (dateStr) => new Date(dateStr);
const getDaysDiff = (d1, d2) => (d1 - d2) / (1000 * 60 * 60 * 24);
const addMonths = (date, months) => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

// --- Sub-Component: Station Edit Modal ---
const StationEditModal = ({ activeStation, stationTypes, colors, onClose, onSave }) => {
  const [formData, setFormData] = useState({ ...activeStation.stop });

  // Update local state when input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div 
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm bg-black/50 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="rounded-xl shadow-2xl w-full max-w-md overflow-hidden border relative bg-white dark:bg-slate-900 transition-all scale-100 flex flex-col max-h-[90vh]" 
        style={{ backgroundColor: colors.panel, borderColor: colors.border, color: colors.text }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Stripe */}
        <div className="h-2 w-full flex-none" style={{ backgroundColor: activeStation.route.color }} />
        
        <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border" 
                            style={{ borderColor: activeStation.route.color, color: activeStation.route.color }}>
                            {activeStation.route.categoryLabel}
                        </span>
                        <span className="text-xs opacity-60 flex items-center gap-1">
                            <ChevronRight size={10} />
                            {activeStation.lane.label || 'Trunk'}
                        </span>
                    </div>
                    <h2 className="text-xl font-bold leading-tight">Edit Station</h2>
                </div>
                <button onClick={onClose} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 transition-colors opacity-50 hover:opacity-100">
                    <X size={20} />
                </button>
            </div>

            <div className="space-y-5">
                
                {/* Labels */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Label Top</label>
                        <input 
                            name="labelTop"
                            value={formData.labelTop || ''}
                            onChange={handleChange}
                            className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            style={{ borderColor: colors.border }}
                            placeholder="e.g. Milestone A"
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Label Bottom</label>
                        <input 
                            name="labelBottom"
                            value={formData.labelBottom || ''}
                            onChange={handleChange}
                            className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            style={{ borderColor: colors.border }}
                            placeholder="e.g. v1.0 Release"
                        />
                    </div>
                </div>

                {/* Description */}
                <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5">Description</label>
                    <textarea 
                        name="description"
                        value={formData.description || ''}
                        onChange={handleChange}
                        rows={3}
                        className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none"
                        style={{ borderColor: colors.border }}
                        placeholder="Enter details..."
                    />
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5 flex items-center gap-1.5"><Calendar size={12} /> Start Date</label>
                        <input 
                            type="date"
                            name="startDate"
                            value={formData.startDate || ''}
                            onChange={handleChange}
                            className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            style={{ borderColor: colors.border }}
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5 flex items-center gap-1.5"><Clock size={12} /> End Date</label>
                        <input 
                            type="date"
                            name="endDate"
                            value={formData.endDate || ''}
                            onChange={handleChange}
                            className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            style={{ borderColor: colors.border }}
                        />
                    </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-4 pt-2">
                     <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5 flex items-center gap-1.5"><Tag size={12} /> Type</label>
                        <select
                            name="type"
                            value={formData.type}
                            onChange={handleChange}
                            className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none capitalize"
                            style={{ borderColor: colors.border }}
                        >
                            {stationTypes.map(t => (
                                <option key={t.id} value={t.id}>{t.label}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1.5 flex items-center gap-1.5"><Info size={12} /> Status</label>
                        <select
                            name="status"
                            value={formData.status || 'notStarted'}
                            onChange={handleChange}
                            className="w-full p-2 rounded border bg-transparent text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all appearance-none capitalize"
                            style={{ borderColor: colors.border }}
                        >
                            <option value="notStarted">Not Started</option>
                            <option value="inProgress">In Progress</option>
                            <option value="atRisk">At Risk</option>
                            <option value="done">Done</option>
                        </select>
                    </div>
                </div>
            </div>
        </div>
        
        <div className="bg-slate-50 dark:bg-slate-900/50 px-6 py-4 border-t flex justify-end gap-3 flex-none" style={{ borderColor: colors.border }}>
            <button onClick={onClose} className="px-4 py-2 bg-transparent hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-sm font-medium transition-colors text-slate-500 dark:text-slate-400">Cancel</button>
            <button 
                onClick={handleSave}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm font-bold shadow-sm transition-all"
            >
                <Save size={14} /> Save Changes
            </button>
        </div>
      </div>
    </div>
  );
};


// --- Main Component ---
export default function SubwayRoadmap() {
  // Data State
  const [data, setData] = useState(INITIAL_DATA);
  const [stationTypes, setStationTypes] = useState(INITIAL_STATION_TYPES);
  
  // UI State
  const [hoveredRouteId, setHoveredRouteId] = useState(null);
  const [hoveredLaneId, setHoveredLaneId] = useState(null);
  const [hoveredStop, setHoveredStop] = useState(null);
  const [activeFilters, setActiveFilters] = useState(new Set(INITIAL_STATION_TYPES.map(i => i.id)));
  const [isCentered, setIsCentered] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null); 
  const [activeStation, setActiveStation] = useState(null); // { stop, lane, route }
  
  // Selection State
  const [selectedEntity, setSelectedEntity] = useState(null); 

  // Drag Scroll State
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeftState, setScrollLeftState] = useState(0);
  const mouseDownPos = useRef({ x: 0, y: 0 }); 

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Settings State
  const [themeMode, setThemeMode] = useState('system'); 
  const [activeTheme, setActiveTheme] = useState('light'); 

  // Form States
  const [newStop, setNewStop] = useState({
    routeId: '', laneId: '', type: 'minorMilestone', startDate: '', endDate: '',
    labelTop: '', labelBottom: '', description: '', status: 'notStarted'
  });
  
  const [newRoute, setNewRoute] = useState({ label: '', color: '#3b82f6' });
  const [newType, setNewType] = useState({ id: '', label: '', shape: 'Circle' });

  const containerRef = useRef(null);

  // --- Theme Logic ---
  useEffect(() => {
    const applyTheme = () => {
      let effectiveTheme = themeMode;
      if (themeMode === 'system') {
        effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      setActiveTheme(effectiveTheme);
      
      if (effectiveTheme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.style.colorScheme = 'dark';
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.style.colorScheme = 'light';
      }
    };

    applyTheme();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => { if (themeMode === 'system') applyTheme(); };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [themeMode]);

  const colors = useMemo(() => {
    const isDark = activeTheme === 'dark';
    return {
      bg: isDark ? '#020617' : '#ffffff',
      text: isDark ? '#f8fafc' : '#0f172a',
      textMuted: isDark ? '#94a3b8' : '#64748b',
      grid: isDark ? '#1e293b' : '#f1f5f9',
      gridYear: isDark ? '#334155' : '#cbd5e1',
      stroke: isDark ? '#f8fafc' : '#ffffff', 
      panel: isDark ? '#0f172a' : '#ffffff',
      border: isDark ? '#1e293b' : '#e2e8f0',
      todayLine: '#ef4444'
    };
  }, [activeTheme]);

  // --- Calculations ---
  const { minDate, maxDate, totalDays, todayX } = useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    let minT = today.getTime();
    let maxT = today.getTime();

    data.forEach(route => {
      route.lanes.forEach(lane => {
        if (lane.mergeDate) {
          const md = parseDate(lane.mergeDate).getTime();
          if (md > maxT) maxT = md;
          if (md < minT) minT = md;
        }
        lane.stops.forEach(stop => {
          const sd = parseDate(stop.startDate).getTime();
          if (sd < minT) minT = sd;
          if (sd > maxT) maxT = sd;
          if (stop.endDate) {
             const ed = parseDate(stop.endDate).getTime();
             if (ed > maxT) maxT = ed;
          }
        });
      });
    });

    let minD = addMonths(new Date(minT), -CONFIG.BUFFER_MONTHS);
    let maxD = addMonths(new Date(maxT), CONFIG.BUFFER_MONTHS);
    const diffDays = getDaysDiff(maxD, minD);
    const todayDiff = getDaysDiff(today, minD);
    const tX = CONFIG.PADDING_X + (todayDiff * CONFIG.PX_PER_DAY);

    return { minDate: minD, maxDate: maxD, totalDays: diffDays, todayX: tX };
  }, [data]);

  const getX = (dateStr) => {
    if (!dateStr) return 0;
    const date = parseDate(dateStr);
    const diff = getDaysDiff(date, minDate);
    return CONFIG.PADDING_X + (diff * CONFIG.PX_PER_DAY);
  };

  const layout = useMemo(() => {
    let currentY = 60; 
    const calculatedRoutes = [];

    data.forEach(route => {
      const routeY = currentY;
      const calculatedLanes = route.lanes.map((lane, index) => {
        const isTrunk = lane.type === 'trunk';
        const laneY = routeY + (isTrunk ? 0 : (index * CONFIG.LANE_OFFSET));
        return { ...lane, y: laneY, isTrunk, routeColor: route.color };
      });
      const routeHeight = Math.max(CONFIG.TRACK_HEIGHT, route.lanes.length * CONFIG.LANE_OFFSET);
      calculatedRoutes.push({ ...route, y: routeY, height: routeHeight, lanes: calculatedLanes });
      currentY += routeHeight + 60; 
    });

    return { routes: calculatedRoutes, totalHeight: currentY };
  }, [data]);

  const timeAxis = useMemo(() => {
    const ticks = [];
    const current = new Date(minDate);
    current.setDate(1); 
    while (current <= maxDate) {
      ticks.push(new Date(current));
      current.setMonth(current.getMonth() + 1);
    }
    return ticks;
  }, [minDate, maxDate]);

  // --- Dimming Logic Calculations ---
  const targetRouteId = useMemo(() => {
    if (hoveredRouteId) return hoveredRouteId;
    if (hoveredLaneId) {
       return data.find(r => r.lanes.some(l => l.id === hoveredLaneId))?.id;
    }
    if (selectedEntity?.type === 'route') return selectedEntity.id;
    if (selectedEntity?.type === 'lane') {
       return data.find(r => r.lanes.some(l => l.id === selectedEntity.id))?.id;
    }
    return null;
  }, [selectedEntity, hoveredRouteId, hoveredLaneId, data]);

  const targetLaneId = useMemo(() => {
    if (hoveredLaneId) return hoveredLaneId;
    if (selectedEntity?.type === 'lane') return selectedEntity.id;
    return null;
  }, [selectedEntity, hoveredLaneId]);


  // --- Effects ---
  useEffect(() => {
    if (containerRef.current && !isCentered && todayX > 0) {
      const container = containerRef.current;
      const scrollPos = todayX - (container.clientWidth / 2);
      requestAnimationFrame(() => {
         container.scrollTo({ left: scrollPos, behavior: 'auto' });
         setIsCentered(true);
      });
    }
  }, [todayX, isCentered, layout.totalHeight]); 

  // --- Drag & Click Handlers ---
  const onMouseDown = (e) => {
    setIsDragging(true);
    setStartX(e.pageX - containerRef.current.offsetLeft);
    setScrollLeftState(containerRef.current.scrollLeft);
    mouseDownPos.current = { x: e.clientX, y: e.clientY };
  };
  
  const onMouseLeave = () => {
    if (isDragging) setIsDragging(false);
    setHoveredRouteId(null);
    setHoveredLaneId(null);
  };
  
  const onMouseUp = () => {
    if (isDragging) setIsDragging(false);
  };
  
  const onMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - containerRef.current.offsetLeft;
    const walk = (x - startX); 
    containerRef.current.scrollLeft = scrollLeftState - walk;
  };

  const onContainerClick = (e) => {
    const dx = Math.abs(e.clientX - mouseDownPos.current.x);
    const dy = Math.abs(e.clientY - mouseDownPos.current.y);
    if (dx < 5 && dy < 5) {
       setSelectedEntity(null);
       setHoveredRouteId(null);
       setHoveredLaneId(null);
    }
  };

  const handleRouteClick = (e, routeId) => {
    e.stopPropagation();
    const dx = Math.abs(e.clientX - mouseDownPos.current.x);
    const dy = Math.abs(e.clientY - mouseDownPos.current.y);
    if (dx > 5 || dy > 5) return; 

    if (selectedEntity?.id === routeId) {
      setSelectedEntity(null);
    } else {
      setSelectedEntity({ type: 'route', id: routeId });
    }
  };

  const handleLaneClick = (e, laneId) => {
    e.stopPropagation();
    const dx = Math.abs(e.clientX - mouseDownPos.current.x);
    const dy = Math.abs(e.clientY - mouseDownPos.current.y);
    if (dx > 5 || dy > 5) return;

    if (selectedEntity?.id === laneId) {
      setSelectedEntity(null);
    } else {
      setSelectedEntity({ type: 'lane', id: laneId });
    }
  };

  const handleStationDoubleClick = (e, stop, lane, route) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveStation({ stop, lane, route });
  };

  // --- Data Update Handlers ---
  const handleSaveStation = (updatedStop) => {
    const newData = data.map(r => {
        // If not the right route, return as is
        if (r.id !== activeStation.route.id) return r;
        
        // Map lanes
        const newLanes = r.lanes.map(l => {
            if (l.id !== activeStation.lane.id) return l;
            
            // Map stops
            const newStops = l.stops.map(s => s.id === updatedStop.id ? updatedStop : s);
            return { ...l, stops: newStops };
        });
        return { ...r, lanes: newLanes };
    });
    
    setData(newData);
    setActiveStation(null); // Close modal
  };

  // --- Actions (Standard) ---
  const toggleFilter = (typeId) => {
    const newFilters = new Set(activeFilters);
    if (newFilters.has(typeId)) newFilters.delete(typeId);
    else newFilters.add(typeId);
    setActiveFilters(newFilters);
  };

  const handleAddStation = () => {
    if (!newStop.routeId || !newStop.laneId || !newStop.startDate) return;

    const newData = data.map(route => {
      if (route.id !== newStop.routeId) return route;
      const newLanes = route.lanes.map(lane => {
        if (lane.id !== newStop.laneId) return lane;
        return {
          ...lane,
          stops: [...lane.stops, {
            id: `stop-${Date.now()}`,
            ...newStop,
            endDate: newStop.endDate || undefined
          }]
        };
      });
      return { ...route, lanes: newLanes };
    });

    setData(newData);
    setIsAddModalOpen(false);
    setNewStop({ ...newStop, description: '', labelTop: '', labelBottom: '' }); 
  };

  const handleAddRoute = () => {
    if (!newRoute.label) return;
    const newId = `route-${Date.now()}`;
    setData([...data, {
      id: newId,
      categoryLabel: newRoute.label,
      color: newRoute.color,
      lanes: [{ id: `${newId}-trunk`, type: 'trunk', mergeDate: null, stops: [] }]
    }]);
    setNewRoute({ label: '', color: '#3b82f6' });
  };

  const confirmDeleteRoute = (routeId) => {
    setData(data.filter(r => r.id !== routeId));
    setDeleteConfirm(null);
  };

  const handleAddType = () => {
    if (!newType.label) return;
    const id = newType.label.toLowerCase().replace(/\s+/g, '');
    setStationTypes([...stationTypes, { ...newType, id }]);
    setActiveFilters(new Set([...activeFilters, id])); 
    setNewType({ id: '', label: '', shape: 'Circle' });
  };

  const confirmDeleteType = (typeId) => {
    setStationTypes(stationTypes.filter(t => t.id !== typeId));
    setDeleteConfirm(null);
  };

  // --- Render Tooltip ---
  const renderTooltip = () => {
    if (!hoveredStop || isDragging || activeStation) return null; 
    const { x, y, data: stopData, parentLane, parentRoute } = hoveredStop;
    const isRightSide = x > window.innerWidth - 300;
    
    return (
      <div 
        className="fixed z-50 p-3 rounded-lg shadow-xl backdrop-blur-md border pointer-events-none transition-opacity"
        style={{
          left: isRightSide ? 'auto' : x + 20,
          right: isRightSide ? window.innerWidth - x + 20 : 'auto',
          top: y - 10,
          backgroundColor: activeTheme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderColor: colors.border,
          color: colors.text,
          maxWidth: '300px'
        }}
      >
        <div className="flex items-center gap-2 mb-2 pb-2 border-b" style={{ borderColor: colors.border }}>
           <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: parentRoute.color }} />
           <span className="font-bold uppercase tracking-wider text-xs opacity-70">{parentLane.label || parentRoute.categoryLabel}</span>
        </div>
        <h4 className="font-bold text-sm mb-1">{stopData.labelTop || stopData.labelBottom || 'Event'}</h4>
        {stopData.description && <p className="text-xs opacity-80 mb-2 leading-relaxed">{stopData.description}</p>}
        <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs opacity-70 mt-2">
           <span>Start:</span> <span className="opacity-100">{stopData.startDate}</span>
           {stopData.endDate && <><span>End:</span> <span className="opacity-100">{stopData.endDate}</span></>}
           {stopData.status && <><span>Status:</span> <span className="opacity-100 capitalize">{stopData.status}</span></>}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen font-sans overflow-hidden transition-colors duration-300" style={{ backgroundColor: colors.bg, color: colors.text }}>
      
      {/* Header */}
      <header className="flex-none px-6 py-3 border-b z-20 flex items-center justify-between shadow-sm h-16 transition-colors duration-300" style={{ backgroundColor: colors.panel, borderColor: colors.border }}>
        <div className="flex items-center gap-6">
          <div className="flex flex-col">
            <h1 className="text-lg font-bold tracking-tight leading-tight">Infrastructure Roadmap</h1>
            <span className="text-[10px] uppercase tracking-wider font-semibold opacity-60">2024-2025</span>
          </div>

          <div className="h-8 w-px mx-2 hidden md:block" style={{ backgroundColor: colors.border }}></div>

          {/* Interactive Legend */}
          <div className="hidden md:flex items-center gap-2 overflow-x-auto no-scrollbar max-w-xl">
            {stationTypes.map(item => {
               const isActive = activeFilters.has(item.id);
               const Shape = ShapeComponents[item.shape] || ShapeComponents.Circle;
               return (
                <button
                  key={item.id}
                  onClick={() => toggleFilter(item.id)}
                  className="flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-normal transition-all border whitespace-normal text-left leading-tight outline-none focus:ring-2 ring-blue-500/20 max-w-[100px]"
                  style={{
                    backgroundColor: isActive ? (activeTheme === 'dark' ? '#1e293b' : '#f1f5f9') : 'transparent',
                    borderColor: isActive ? colors.border : 'transparent',
                    color: isActive ? colors.text : colors.textMuted
                  }}
                >
                  {isActive && <Check size={10} strokeWidth={3} className="text-current flex-shrink-0" />}
                  <svg width="10" height="10" className="overflow-visible flex-shrink-0" style={{ color: isActive ? colors.text : colors.textMuted }}>
                     <Shape cx={5} cy={5} color="currentColor" active={false} />
                  </svg>
                  <span>{item.label}</span>
                </button>
               );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              if (containerRef.current) {
                const scrollPos = todayX - (containerRef.current.clientWidth / 2);
                containerRef.current.scrollTo({ left: scrollPos, behavior: 'smooth' });
              }
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors opacity-70 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Calendar size={14} />
            <span className="hidden sm:inline">Today</span>
          </button>
          
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium shadow-sm transition-colors"
          >
            <Plus size={16} />
            <span className="hidden sm:inline">Add</span>
          </button>

          <button 
            onClick={() => setIsSettingsModalOpen(true)}
            className="p-2 rounded-md transition-colors opacity-70 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Settings"
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      {/* Hero Chart Area */}
      <main 
        className="flex-1 overflow-x-auto overflow-y-auto relative cursor-grab active:cursor-grabbing custom-scrollbar transition-colors duration-300" 
        style={{ backgroundColor: activeTheme === 'dark' ? '#0f172a' : '#f8fafc' }}
        ref={containerRef}
        onMouseDown={onMouseDown}
        onMouseLeave={onMouseLeave}
        onMouseUp={onMouseUp}
        onMouseMove={onMouseMove}
        onClick={onContainerClick}
      >
        <div className="min-w-max p-8 pb-20 relative h-full">
          <svg 
            width={Math.max(window.innerWidth, CONFIG.PADDING_X * 2 + (totalDays * CONFIG.PX_PER_DAY))} 
            height={Math.max(window.innerHeight - 100, layout.totalHeight + 50)}
            className="block"
          >
            {/* Grid & Axis */}
            <g className="select-none pointer-events-none">
               <line x1={todayX} x2={todayX} y1={0} y2={layout.totalHeight + 50} stroke={colors.todayLine} strokeWidth="1" strokeDasharray="4 4" className="opacity-50" />
               <text x={todayX} y={20} textAnchor="middle" fill={colors.todayLine} className="text-[10px] font-bold uppercase tracking-widest">Today</text>

               {timeAxis.map((date, i) => {
                 const x = getX(date.toISOString().slice(0, 10));
                 const isYear = date.getMonth() === 0;
                 return (
                   <g key={`tick-${i}`} transform={`translate(${x}, 0)`}>
                     <line y1="30" y2={layout.totalHeight + 40} stroke={isYear ? colors.gridYear : colors.grid} strokeWidth={isYear ? 2 : 1} strokeDasharray={isYear ? "" : "4 4"} />
                     <text y={25} textAnchor="middle" fill={isYear ? colors.text : colors.textMuted} className={`text-[10px] ${isYear ? 'font-bold text-xs' : ''}`}>
                       {date.toLocaleDateString('en-US', { month: 'short', year: isYear ? 'numeric' : undefined })}
                     </text>
                   </g>
                 );
               })}
            </g>

            {/* Routes */}
            {layout.routes.map(route => {
              const isDimmed = targetRouteId && targetRouteId !== route.id;

              return (
                <g 
                  key={route.id} 
                  className={`transition-opacity duration-300 ${isDimmed ? 'opacity-20' : 'opacity-100'}`}
                  onMouseEnter={() => !isDragging && setHoveredRouteId(route.id)}
                  onMouseLeave={() => setHoveredRouteId(null)}
                  onClick={(e) => handleRouteClick(e, route.id)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Hit Area for Group Hover Consistency */}
                  <rect 
                    x={0} y={route.y - 30} 
                    width={Math.max(window.innerWidth, CONFIG.PADDING_X * 2 + (totalDays * CONFIG.PX_PER_DAY))} 
                    height={route.height + 20} 
                    fill="transparent" 
                  />

                  {/* Category Label */}
                  <foreignObject x={20} y={route.y - 16} width="200" height="30" className="pointer-events-none">
                     <div className="sticky left-4 inline-block">
                       <div className="backdrop-blur px-2 py-0.5 rounded border text-[11px] font-bold shadow-sm"
                            style={{ backgroundColor: activeTheme === 'dark' ? 'rgba(15,23,42,0.8)' : 'rgba(255,255,255,0.9)', borderColor: colors.border, color: colors.text }}>
                          {route.categoryLabel}
                       </div>
                     </div>
                  </foreignObject>

                  {/* Lanes */}
                  {route.lanes.map(lane => {
                    const isLaneDimmed = targetLaneId && targetLaneId !== lane.id;
                    const opacityClass = isLaneDimmed ? 'opacity-40' : 'opacity-100';

                    const startX = getX(lane.stops.reduce((min, s) => {
                         const d = parseDate(s.startDate);
                         return d < min ? d : min;
                    }, new Date('2099-01-01')).toISOString().split('T')[0]) - 80;
                    const endX = lane.mergeDate ? getX(lane.mergeDate) : getX(maxDate.toISOString().split('T')[0]);
                    
                    let pathD = '';
                    if (lane.isTrunk) {
                      pathD = `M ${minDate ? 0 : startX},${lane.y} L ${endX},${lane.y}`;
                    } else {
                      const trunkY = route.lanes.find(l => l.isTrunk).y;
                      const cX = endX - CONFIG.CURVE_INTENSITY;
                      pathD = `M ${startX},${lane.y} L ${endX - CONFIG.CURVE_INTENSITY * 1.5},${lane.y} C ${cX},${lane.y} ${cX},${trunkY} ${endX},${trunkY}`;
                    }

                    return (
                      <g 
                        key={lane.id} 
                        className={`transition-opacity duration-300 ${opacityClass}`}
                        onMouseEnter={(e) => { e.stopPropagation(); !isDragging && setHoveredLaneId(lane.id); }}
                        onMouseLeave={(e) => { e.stopPropagation(); setHoveredLaneId(null); }}
                        onClick={(e) => handleLaneClick(e, lane.id)}
                      >
                        {!lane.isTrunk && lane.label && (
                           <text x={startX} y={lane.y - 8} className="text-[9px] font-bold tracking-wider uppercase" fill={colors.textMuted}>{lane.label}</text>
                        )}

                        <path d={pathD} fill="none" stroke={route.color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="drop-shadow-sm hover:stroke-[8] transition-all" />
                        
                        {!lane.isTrunk && lane.mergeDate && (
                           <circle cx={endX} cy={route.lanes.find(l => l.isTrunk).y} r="3" fill={colors.bg} stroke={route.color} strokeWidth="2" />
                        )}

                        {/* Stops */}
                        {lane.stops.map(stop => {
                          if (!activeFilters.has(stop.type)) return null;
                          const cx = getX(stop.startDate);
                          const cy = lane.y;
                          const typeDef = stationTypes.find(t => t.id === stop.type);
                          const ShapeComponent = typeDef ? (ShapeComponents[typeDef.shape] || ShapeComponents.Circle) : ShapeComponents.Circle;
                          
                          let durationWidth = 0;
                          if (stop.endDate) durationWidth = getX(stop.endDate) - cx;
                          const isActive = hoveredStop && hoveredStop.data.id === stop.id;

                          return (
                            <g 
                              key={stop.id} 
                              className="cursor-pointer group"
                              onMouseEnter={(e) => {
                                if (isDragging) return;
                                const rect = e.target.getBoundingClientRect();
                                setHoveredStop({ x: rect.left, y: rect.top, data: stop, parentLane: lane, parentRoute: route });
                              }}
                              onMouseLeave={() => setHoveredStop(null)}
                              onDoubleClick={(e) => handleStationDoubleClick(e, stop, lane, route)}
                            >
                              {stop.endDate && (
                                <rect x={cx} y={cy - 6} width={durationWidth} height={12} rx={6} fill={route.color} className="opacity-30" />
                              )}
                              <circle cx={cx} cy={cy} r={20} fill="transparent" />
                              <g style={{ color: colors.stroke }}> 
                                <ShapeComponent cx={cx} cy={cy} color={route.color} active={isActive} dimmed={false} />
                              </g>
                              {stop.labelTop && (
                                <text x={cx} y={cy - 20} textAnchor="middle" fill={isActive ? colors.text : colors.textMuted} className={`text-[9px] font-medium transition-all ${isActive ? 'scale-110 font-bold -translate-y-1' : ''}`}>{stop.labelTop}</text>
                              )}
                              {stop.labelBottom && (
                                <text x={cx} y={cy + 24} textAnchor="middle" fill={isActive ? colors.text : colors.textMuted} className={`text-[9px] font-medium transition-all ${isActive ? 'scale-110 font-bold translate-y-1' : ''}`}>{stop.labelBottom}</text>
                              )}
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      </main>

      {/* Station Detail Modal (Double Click) */}
      {activeStation && (
        <StationEditModal 
            activeStation={activeStation}
            stationTypes={stationTypes}
            colors={colors}
            onClose={() => setActiveStation(null)}
            onSave={handleSaveStation}
        />
      )}

      {/* Add Station Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-black/50">
          <div className="rounded-xl shadow-2xl w-full max-w-lg overflow-hidden border" style={{ backgroundColor: colors.panel, borderColor: colors.border, color: colors.text }}>
            <div className="px-6 py-4 border-b flex justify-between items-center" style={{ borderColor: colors.border, backgroundColor: activeTheme === 'dark' ? '#1e293b' : '#f8fafc' }}>
              <h3 className="font-bold text-lg">Add New Station</h3>
              <button onClick={() => setIsAddModalOpen(false)} style={{ color: colors.textMuted }}><X size={20} /></button>
            </div>
            
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-70">Route</label>
                  <select 
                    className="w-full p-2 border rounded text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-transparent"
                    style={{ borderColor: colors.border }}
                    value={newStop.routeId}
                    onChange={(e) => setNewStop({...newStop, routeId: e.target.value, laneId: ''})}
                  >
                    <option value="">Select Route...</option>
                    {data.map(r => <option key={r.id} value={r.id}>{r.categoryLabel}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-70">Lane</label>
                  <select 
                    className="w-full p-2 border rounded text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-transparent"
                    style={{ borderColor: colors.border }}
                    value={newStop.laneId}
                    onChange={(e) => setNewStop({...newStop, laneId: e.target.value})}
                    disabled={!newStop.routeId}
                  >
                    <option value="">Select Lane...</option>
                    {data.find(r => r.id === newStop.routeId)?.lanes.map(l => (
                      <option key={l.id} value={l.id}>{l.label || 'Trunk'}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                 <label className="block text-xs font-semibold mb-1 opacity-70">Station Type</label>
                 <div className="grid grid-cols-3 gap-2">
                   {stationTypes.map(item => {
                     const Shape = ShapeComponents[item.shape] || ShapeComponents.Circle;
                     return (
                       <button
                         key={item.id}
                         onClick={() => setNewStop({...newStop, type: item.id})}
                         className={`flex items-center justify-center gap-2 p-2 border rounded text-xs transition-colors`}
                         style={{ 
                            backgroundColor: newStop.type === item.id ? (activeTheme === 'dark' ? '#1e293b' : '#eff6ff') : 'transparent',
                            borderColor: newStop.type === item.id ? '#3b82f6' : colors.border,
                            color: newStop.type === item.id ? '#3b82f6' : colors.textMuted
                         }}
                       >
                          <div className="scale-75">
                            <svg width="24" height="24" className="overflow-visible">
                              <Shape cx={12} cy={12} color="currentColor" active={true} />
                            </svg>
                          </div>
                          {item.label}
                       </button>
                     );
                   })}
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-70">Start Date *</label>
                  <input type="date" className="w-full p-2 border rounded text-sm outline-none focus:ring-2 bg-transparent" style={{ borderColor: colors.border }}
                      value={newStop.startDate} onChange={(e) => setNewStop({...newStop, startDate: e.target.value})} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 opacity-70">End Date</label>
                  <input type="date" className="w-full p-2 border rounded text-sm outline-none focus:ring-2 bg-transparent" style={{ borderColor: colors.border }}
                      value={newStop.endDate} onChange={(e) => setNewStop({...newStop, endDate: e.target.value})} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-xs font-semibold mb-1 opacity-70">Label Top</label>
                    <input type="text" className="w-full p-2 border rounded text-sm outline-none focus:ring-2 bg-transparent" style={{ borderColor: colors.border }}
                      value={newStop.labelTop} onChange={(e) => setNewStop({...newStop, labelTop: e.target.value})} />
                 </div>
                 <div>
                    <label className="block text-xs font-semibold mb-1 opacity-70">Label Bottom</label>
                    <input type="text" className="w-full p-2 border rounded text-sm outline-none focus:ring-2 bg-transparent" style={{ borderColor: colors.border }}
                      value={newStop.labelBottom} onChange={(e) => setNewStop({...newStop, labelBottom: e.target.value})} />
                 </div>
              </div>

              <div>
                  <label className="block text-xs font-semibold mb-1 opacity-70">Description</label>
                  <textarea rows={2} className="w-full p-2 border rounded text-sm outline-none focus:ring-2 bg-transparent" style={{ borderColor: colors.border }}
                    value={newStop.description} onChange={(e) => setNewStop({...newStop, description: e.target.value})} />
              </div>
            </div>

            <div className="p-6 border-t flex justify-end gap-3" style={{ borderColor: colors.border, backgroundColor: activeTheme === 'dark' ? '#1e293b' : '#f8fafc' }}>
              <button onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-sm font-medium rounded hover:bg-opacity-80" style={{ color: colors.textMuted }}>Cancel</button>
              <button onClick={handleAddStation} disabled={!newStop.routeId || !newStop.laneId || !newStop.startDate} className="px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded shadow-sm disabled:opacity-50">Add Station</button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-black/50">
          <div className="rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden border flex flex-col max-h-[85vh]" style={{ backgroundColor: colors.panel, borderColor: colors.border, color: colors.text }}>
            
            <div className="px-6 py-4 border-b flex justify-between items-center bg-slate-50/50" style={{ borderColor: colors.border }}>
              <h3 className="font-bold text-lg flex items-center gap-2"><Settings size={20} /> Settings</h3>
              <button onClick={() => setIsSettingsModalOpen(false)} style={{ color: colors.textMuted }}><X size={20} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              
              {/* Theme Settings */}
              <section>
                <h4 className="text-xs font-bold uppercase tracking-wider opacity-50 mb-4">Appearance</h4>
                <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg inline-flex" style={{ border: `1px solid ${colors.border}` }}>
                  {[
                    { id: 'light', icon: Sun, label: 'Light' },
                    { id: 'dark', icon: Moon, label: 'Dark' },
                    { id: 'system', icon: Monitor, label: 'System' }
                  ].map(mode => (
                    <button
                      key={mode.id}
                      onClick={() => setThemeMode(mode.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${themeMode === mode.id ? 'bg-white dark:bg-slate-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}
                    >
                      <mode.icon size={14} /> {mode.label}
                    </button>
                  ))}
                </div>
              </section>

              {/* Route Management */}
              <section>
                <h4 className="text-xs font-bold uppercase tracking-wider opacity-50 mb-4">Routes List</h4>
                <div className="space-y-3 mb-4">
                  {data.map(route => {
                    const isDeleting = deleteConfirm?.type === 'route' && deleteConfirm?.id === route.id;
                    return (
                      <div key={route.id} className="flex items-center justify-between p-3 border rounded-lg transition-colors" style={{ borderColor: colors.border, backgroundColor: isDeleting ? (activeTheme === 'dark' ? '#450a0a' : '#fef2f2') : 'transparent' }}>
                        {isDeleting ? (
                          <div className="flex items-center justify-between w-full gap-2">
                             <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-medium text-sm">
                                <AlertCircle size={16} />
                                <span>Delete "{route.categoryLabel}"?</span>
                             </div>
                             <div className="flex gap-2">
                                <button onClick={() => confirmDeleteRoute(route.id)} className="bg-red-600 text-white px-3 py-1.5 rounded text-xs font-bold hover:bg-red-700">Confirm</button>
                                <button onClick={() => setDeleteConfirm(null)} className="px-3 py-1.5 rounded text-xs font-medium hover:bg-black/10 transition-colors">Cancel</button>
                             </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-3">
                              <span className="w-4 h-4 rounded-full shadow-sm" style={{ backgroundColor: route.color }} />
                              <span className="font-medium text-sm">{route.categoryLabel}</span>
                              <span className="text-xs opacity-50">({route.lanes.reduce((acc, l) => acc + l.stops.length, 0)} stops)</span>
                            </div>
                            <button 
                              onClick={() => setDeleteConfirm({ type: 'route', id: route.id })} 
                              className="opacity-50 hover:opacity-100 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400 p-2 rounded transition-all" 
                              title="Delete Route"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                {/* Add Route Form */}
                <div className="flex gap-2 items-end p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border" style={{ borderColor: colors.border }}>
                   <div className="flex-1">
                      <label className="block text-xs font-semibold mb-1 opacity-70">New Route Name</label>
                      <input 
                        className="w-full p-2 border rounded text-sm bg-transparent" 
                        style={{ borderColor: colors.border }}
                        placeholder="e.g. Data Science"
                        value={newRoute.label} 
                        onChange={e => setNewRoute({...newRoute, label: e.target.value})}
                      />
                   </div>
                   <div className="w-20">
                      <label className="block text-xs font-semibold mb-1 opacity-70">Color</label>
                      <input 
                         type="color" 
                         className="w-full h-9 p-0 border-0 rounded cursor-pointer" 
                         value={newRoute.color} 
                         onChange={e => setNewRoute({...newRoute, color: e.target.value})} 
                      />
                   </div>
                   <button 
                     onClick={handleAddRoute} 
                     disabled={!newRoute.label}
                     className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50 h-9"
                   >
                     Add
                   </button>
                </div>
              </section>

              {/* Station Type Management */}
              <section>
                <h4 className="text-xs font-bold uppercase tracking-wider opacity-50 mb-4">Event Types (Legend)</h4>
                <div className="space-y-2 mb-4">
                   {stationTypes.map(type => {
                     const Shape = ShapeComponents[type.shape] || ShapeComponents.Circle;
                     const isDeleting = deleteConfirm?.type === 'type' && deleteConfirm?.id === type.id;
                     
                     return (
                       <div key={type.id} className="flex items-center justify-between p-2 border-b last:border-0" style={{ borderColor: colors.border }}>
                          {isDeleting ? (
                             <div className="flex items-center justify-between w-full gap-2 py-1">
                                <span className="text-sm font-medium text-red-600 dark:text-red-400">Delete "{type.label}"?</span>
                                <div className="flex gap-2">
                                  <button onClick={() => confirmDeleteType(type.id)} className="bg-red-600 text-white px-2 py-1 rounded text-xs">Yes</button>
                                  <button onClick={() => setDeleteConfirm(null)} className="bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded text-xs">No</button>
                                </div>
                             </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-3">
                                 <div className="text-slate-400"><svg width="16" height="16"><Shape cx={8} cy={8} color="currentColor" active={false} /></svg></div>
                                 <span className="text-sm">{type.label}</span>
                              </div>
                              <button 
                                onClick={() => setDeleteConfirm({ type: 'type', id: type.id })} 
                                className="text-slate-400 hover:text-red-500 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                       </div>
                     );
                   })}
                </div>

                {/* Add Type Form */}
                <div className="flex gap-2 items-end p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border" style={{ borderColor: colors.border }}>
                   <div className="flex-1">
                      <label className="block text-xs font-semibold mb-1 opacity-70">New Type Name</label>
                      <input 
                        className="w-full p-2 border rounded text-sm bg-transparent" 
                        style={{ borderColor: colors.border }}
                        placeholder="e.g. Legal Review"
                        value={newType.label} 
                        onChange={e => setNewType({...newType, label: e.target.value})}
                      />
                   </div>
                   <div className="w-32">
                      <label className="block text-xs font-semibold mb-1 opacity-70">Shape</label>
                      <select 
                         className="w-full p-2 border rounded text-sm bg-transparent" 
                         style={{ borderColor: colors.border }}
                         value={newType.shape} 
                         onChange={e => setNewType({...newType, shape: e.target.value})}
                      >
                         {Object.keys(ShapeComponents).map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                   </div>
                   <button 
                     onClick={handleAddType} 
                     disabled={!newType.label}
                     className="px-4 py-2 bg-blue-600 text-white rounded text-sm font-medium hover:bg-blue-700 disabled:opacity-50 h-9"
                   >
                     Add
                   </button>
                </div>
              </section>
            </div>

            <div className="p-4 border-t" style={{ borderColor: colors.border }}>
              <button onClick={() => setIsSettingsModalOpen(false)} className="w-full py-2 bg-slate-100 dark:bg-slate-800 text-sm font-medium rounded hover:opacity-80 transition-colors">Close Settings</button>
            </div>

          </div>
        </div>
      )}

      {renderTooltip()}
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { height: 8px; width: 8px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: ${activeTheme === 'dark' ? '#334155' : '#cbd5e1'}; border-radius: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: ${activeTheme === 'dark' ? '#475569' : '#94a3b8'}; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}