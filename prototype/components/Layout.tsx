import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard, Bot, Users, ShieldAlert, Settings, LogOut,
  Globe, Menu, Home, Folder, ChevronDown, User as UserIcon,
  FileText, Upload, HardDrive, List, Layers, ArrowLeftRight, Database,
  Bell, PackagePlus, Undo2, ScanText
} from 'lucide-react';
import { UserRole, Language } from '../types';
import { TRANSLATIONS } from '../translations';
import { MOCK_TEAMS } from '../mock-data/teams.mock';

interface LayoutProps {
  children: React.ReactNode;
  currentUserRole: UserRole;
  onToggleRole: () => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (view: 'TRACKING' | 'AGENT_LIST' | 'UPLOAD' | 'WORKFLOW_LIST' | 'DATA_COMPARISON_JOBS' | 'DATA_COMPARISON_WORKFLOW' | 'DATA_COMPARISON_RULE' | 'DATA_COMPARISON_WORKFLOW_BUILDER' | 'SETTINGS_DOC_TYPE_MASTER' | 'SETTINGS_LABEL_SCHEMA' | 'SETTINGS_MASTER_DATA' | 'SETTINGS_JOB_PRESET' | 'SETTINGS_OCR_TUNING_TRACKING' | 'SETTINGS_OCR_TUNING') => void;
  onNotificationClick: (jobId: string) => void;
  // Which team the signed-in user is currently acting as — switchable from the profile menu so
  // QA can preview team-scoped views (shipment presets, OCR schema ownership, ...) without a
  // real multi-account login. Defaults to Operation.
  currentTeam?: string;
  onTeamChange?: (team: string) => void;
}

interface AppNotification {
  id: string;
  type: 'NEW_SHIPMENT' | 'FLOW_REJECTED';
  jobId: string;
  reference: string;
  workflowName: string;
  timestamp: string;
  read: boolean;
}

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-1',
    type: 'FLOW_REJECTED',
    jobId: 'job-004a',
    reference: 'KR-TH-2026-00567',
    workflowName: 'Korea Cosmetics Processing',
    timestamp: '29 APR 2026 09:10',
    read: false
  },
  {
    id: 'notif-2',
    type: 'NEW_SHIPMENT',
    jobId: 'job-012a',
    reference: 'EU-TH-2026-00778',
    workflowName: 'EU Fashion & Apparel Rules',
    timestamp: '29 APR 2026 08:00',
    read: false
  }
];

export const Layout: React.FC<LayoutProps> = ({ children, currentUserRole, onToggleRole, language, onLanguageChange, onNavigate, onNotificationClick, currentTeam = 'cds', onTeamChange }) => {
  const currentTeamLabel = MOCK_TEAMS.find(t => t.value === currentTeam)?.label || currentTeam;
  const [collapsed, setCollapsed] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Click-outside close instead of onBlur — onBlur fires the moment focus leaves the toggle
  // button (e.g. the instant the team-switch <select> below gets clicked), which used to close
  // this whole menu before a native <select> popup even had a chance to register a choice.
  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileOpen]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [activeMenu, setActiveMenu] = useState(
    () => (typeof window !== 'undefined' && window.location.pathname === '/ocr-turning' ? 'settings_ocr_tuning' : 'comparison_jobs')
  );
  // keep the sidebar highlight right when the view is changed from outside (e.g. jumping to a comment pin)
  useEffect(() => {
    const menuOf: Record<string, string> = {
      TRACKING: 'tracking', UPLOAD: 'upload', AGENT_LIST: 'agent', WORKFLOW_LIST: 'workflow',
      DATA_COMPARISON_JOBS: 'comparison_jobs', DATA_COMPARISON_WORKFLOW: 'comparison_workflow', DATA_COMPARISON_RULE: 'comparison_rule',
      SETTINGS_DOC_TYPE_MASTER: 'settings_doc_type', SETTINGS_LABEL_SCHEMA: 'settings_doc_type',
      SETTINGS_MASTER_DATA: 'settings_master_data', SETTINGS_JOB_PRESET: 'settings_job_preset',
      SETTINGS_OCR_TUNING_TRACKING: 'settings_ocr_tuning',
    };
    const sync = (e: Event) => { const menu = menuOf[(e as CustomEvent).detail]; if (menu) setActiveMenu(menu); };
    window.addEventListener('change-view', sync);
    return () => window.removeEventListener('change-view', sync);
  }, []);
  const t = TRANSLATIONS[language];
  const unreadCount = notifications.filter(n => !n.read).length;

  const handleNotificationItemClick = (notif: AppNotification) => {
    setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
    setNotifOpen(false);
    setActiveMenu('comparison_jobs');
    onNotificationClick(notif.jobId);
  };

  // Sidebar Sub-menu Logic
  const [exDocOpen, setExDocOpen] = useState(true);
  const [comparisonOpen, setComparisonOpen] = useState(true);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={`bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'}`}
      >
        <div className={`h-16 flex items-center px-4 ${collapsed ? 'justify-center' : ''}`}>
           {collapsed ? (
             <div className="cursor-pointer flex items-center justify-center">
               <img src="/logo-bizx-mark.svg" alt="BizX" width={28} height={28} className="select-none" />
             </div>
           ) : (
             <div className="cursor-pointer w-full flex items-center justify-center">
               <img src="/logo-bizx.svg" alt="BizX — Business Exchange" className="select-none h-11 w-auto" />
             </div>
           )}
        </div>

        <nav className="flex-1 py-4 flex flex-col gap-1 overflow-y-auto custom-scrollbar">
            
            {/* ExDoc Menu Group */}
            <div className="px-3 mb-2">
                {!collapsed && (
                  <button 
                    onClick={() => setExDocOpen(!exDocOpen)}
                    className="flex items-center justify-between w-full px-3 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
                  >
                     <div className="flex items-center gap-2">
                        <FileText size={18} />
                        <span>{t.exDoc}</span>
                     </div>
                     <ChevronDown size={14} className={`transition-transform ${exDocOpen ? 'rotate-180' : ''}`} />
                  </button>
                )}
                
                {(exDocOpen || collapsed) && (
                   <div className={`mt-1 flex flex-col gap-1 ${collapsed ? 'items-center' : 'pl-4'}`}>
                      <button 
                        onClick={() => { setActiveMenu('upload'); onNavigate('UPLOAD'); }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors font-medium text-sm w-full
                            ${activeMenu === 'upload' ? 'bg-[#1f5df9] text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                            ${collapsed ? 'justify-center' : ''}`}
                        title={collapsed ? t.uploadDoc : undefined}
                      >
                         <Upload size={18} />
                         {!collapsed && <span>{t.uploadDoc}</span>}
                      </button>
                      
                      <button 
                        onClick={() => { setActiveMenu('tracking'); onNavigate('TRACKING'); }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors font-medium text-sm w-full
                            ${activeMenu === 'tracking' ? 'bg-[#1f5df9] text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'} 
                            ${collapsed ? 'justify-center' : ''}`}
                        title={collapsed ? t.docTracking : undefined}
                      >
                         <List size={18} />
                         {!collapsed && <span>{t.docTracking}</span>}
                      </button>
                   </div>
                )}
            </div>

            {/* Supply Chain Drive Menu Group (Top Level) */}
            <div className="px-3 mb-2">
                 <button 
                    className={`flex items-center gap-2 w-full px-3 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors
                        ${collapsed ? 'justify-center' : ''}`}
                    title={collapsed ? t.supplyChain : undefined}
                  >
                     <HardDrive size={18} />
                     {!collapsed && <span>{t.supplyChain}</span>}
                  </button>
            </div>

            {/* Dataset Builder Menu Group (Top Level) */}
            <div className="px-3 mb-2">
                 <button 
                    onClick={() => { setActiveMenu('workflow'); onNavigate('WORKFLOW_LIST'); }}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors font-medium text-sm w-full
                        ${activeMenu === 'workflow' ? 'bg-[#1f5df9] text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'} 
                        ${collapsed ? 'justify-center' : ''}`}
                    title={collapsed ? t.datasetBuilder : undefined}
                  >
                     <Layers size={18} />
                     {!collapsed && <span>{t.datasetBuilder}</span>}
                  </button>
            </div>

            {/* Data Comparison Menu Group (Top Level) */}
            <div className="px-3 mb-2">
                 {!collapsed && (
                   <button
                     onClick={() => {
                        setComparisonOpen(!comparisonOpen);
                        setActiveMenu('comparison_jobs');
                        onNavigate('DATA_COMPARISON_JOBS');
                     }}
                     className="flex items-center justify-between w-full px-3 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
                   >
                      <div className="flex items-center gap-2">
                         <ArrowLeftRight size={18} />
                         <span>{t.dataComparison}</span>
                      </div>
                      <ChevronDown size={14} className={`transition-transform ${comparisonOpen ? 'rotate-180' : ''}`} />
                   </button>
                 )}
                 
                 {(comparisonOpen || collapsed) && (
                    <div className={`mt-1 flex flex-col gap-1 ${collapsed ? 'items-center' : 'pl-4'}`}>
                       <button 
                         onClick={() => { setActiveMenu('comparison_jobs'); onNavigate('DATA_COMPARISON_JOBS'); }}
                         className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors font-medium text-sm w-full
                             ${activeMenu === 'comparison_jobs' ? 'bg-[#1f5df9] text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                             ${collapsed ? 'justify-center' : ''}`}
                         title={collapsed ? t.jobList : undefined}
                       >
                          <List size={18} />
                          {!collapsed && <span>{t.jobList}</span>}
                       </button>

                       <button 
                         onClick={() => { setActiveMenu('comparison_workflow'); onNavigate('DATA_COMPARISON_WORKFLOW'); }}
                         className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors font-medium text-sm w-full
                             ${activeMenu === 'comparison_workflow' ? 'bg-[#1f5df9] text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                             ${collapsed ? 'justify-center' : ''}`}
                         title={collapsed ? t.manageWorkflow : undefined}
                       >
                          <Layers size={18} />
                          {!collapsed && <span>{t.manageWorkflow}</span>}
                       </button>

                       <button 
                         onClick={() => { setActiveMenu('comparison_rule'); onNavigate('DATA_COMPARISON_RULE'); }}
                         className={`flex items-center gap-3 px-3 py-2.5 rounded-[4px] transition-colors font-medium text-sm w-full
                             ${activeMenu === 'comparison_rule' ? 'bg-[#1f5df9] text-white shadow-md' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
                             ${collapsed ? 'justify-center' : ''}`}
                         title={collapsed ? t.manageRule : undefined}
                       >
                          <ShieldAlert size={18} />
                          {!collapsed && <span>{t.manageRule}</span>}
                       </button>
                    </div>
                 )}
            </div>

        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header */}
        <header className={`h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 shrink-0 transition-all ${profileOpen ? 'z-[1100]' : 'z-[100]'}`}>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setCollapsed(!collapsed)}
              className="p-2 hover:bg-slate-100 rounded-[4px] text-slate-600 transition-colors"
            >
              <Menu size={20} />
            </button>
            
            <div className="hidden md:flex items-center text-sm text-slate-500">
              <span className="flex items-center gap-1 hover:text-slate-700 cursor-pointer">
                <Home size={14} /> {language === 'TH' ? 'หน้าแรก' : 'Home'}
              </span>
              <span className="mx-2">/</span>
              {(activeMenu === 'upload' || activeMenu === 'tracking') ? (
                <>
                  <span className="flex items-center gap-1">
                    <Folder size={14} /> {t.exDoc}
                  </span>
                  <span className="mx-2">/</span>
                  <span className="flex items-center gap-1 font-semibold text-slate-800">
                    {activeMenu === 'upload' ? t.uploadDoc : t.docTracking}
                  </span>
                </>
              ) : activeMenu.startsWith('comparison_') ? (
                <>
                   <span className="flex items-center gap-1">
                    <ArrowLeftRight size={14} /> {t.dataComparison}
                  </span>
                  <span className="mx-2">/</span>
                  <span className="flex items-center gap-1 font-semibold text-slate-800">
                    {activeMenu === 'comparison_jobs' ? t.jobList : activeMenu === 'comparison_workflow' ? t.manageWorkflow : t.manageRule}
                  </span>
                </>
              ) : (activeMenu === 'settings_doc_type' || activeMenu === 'settings_label_schema' || activeMenu === 'settings_job_preset' || activeMenu === 'settings_master_data') ? (
                <>
                  <span className="flex items-center gap-1">
                    <Settings size={14} /> {language === 'TH' ? 'ตั้งค่า' : 'Settings'}
                  </span>
                  <span className="mx-2">/</span>
                  <span className="flex items-center gap-1 font-semibold text-slate-800">
                    {activeMenu === 'settings_doc_type'
                      ? (language === 'TH' ? 'ตั้งค่า Doc Type' : 'Doc Type Settings')
                      : activeMenu === 'settings_job_preset'
                      ? (language === 'TH' ? 'ตั้งค่าชุด Shipment เริ่มต้น' : 'Starting Shipment Set Settings')
                      : activeMenu === 'settings_master_data'
                      ? (language === 'TH' ? 'ตั้งค่า Master data' : 'Master Data Settings')
                      : (language === 'TH' ? 'ตั้งค่า Label schema' : 'Label Schema Settings')}
                  </span>
                </>
              ) : activeMenu === 'settings_ocr_tuning' ? (
                <span className="flex items-center gap-1 font-semibold text-slate-800">
                  <ScanText size={14} /> {language === 'TH' ? 'ปรับการอ่านเอกสาร' : 'OCR Tuning'}
                </span>
              ) : (
                <span className="flex items-center gap-1 font-semibold text-slate-800">
                  {activeMenu === 'workflow' ? t.datasetBuilder : t.agentManagement}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              onBlur={() => setTimeout(() => setNotifOpen(false), 200)}
              className="relative p-2 hover:bg-slate-100 rounded-[4px] text-slate-600 transition-colors"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border border-white"></span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-slate-100 py-1 z-[1200] animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-3 border-b border-slate-100 font-bold text-[#010136] text-sm">
                  {language === 'TH' ? 'การแจ้งเตือน' : 'Notifications'}
                </div>
                {notifications.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-400">
                    {language === 'TH' ? 'ไม่มีการแจ้งเตือน' : 'No notifications'}
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.map(notif => (
                      <button
                        key={notif.id}
                        onMouseDown={() => handleNotificationItemClick(notif)}
                        className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 border-b border-slate-50 last:border-b-0 transition-colors ${!notif.read ? 'bg-blue-50/40' : ''}`}
                      >
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${notif.type === 'NEW_SHIPMENT' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                          {notif.type === 'NEW_SHIPMENT' ? <PackagePlus size={16} /> : <Undo2 size={16} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-slate-700">
                            {notif.type === 'NEW_SHIPMENT'
                              ? (language === 'TH' ? 'มี Shipment ใหม่เข้ามา' : 'New shipment received')
                              : (language === 'TH' ? 'Flow ถูกส่งกลับให้แก้ไข' : 'Flow was sent back for correction')}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate">{notif.reference} · {notif.workflowName}</div>
                          <div className="text-[10px] text-slate-400 mt-1">{notif.timestamp}</div>
                        </div>
                        {!notif.read && <span className="w-1.5 h-1.5 mt-1 bg-[#1f5df9] rounded-full shrink-0"></span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-3 hover:bg-slate-50 p-2 rounded-[4px] transition-colors border border-transparent hover:border-slate-100"
            >
              <div className="hidden sm:flex flex-col items-end">
                 <span className="text-sm font-bold text-[#010136] leading-tight">Kunawut W.</span>
                 <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                   <span>{currentUserRole}</span>
                   <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                   <span className="text-[#1f5df9] font-black">{language === 'TH' ? `ทีม ${currentTeamLabel.toUpperCase()}` : `${currentTeamLabel.toUpperCase()} TEAM`}</span>
                 </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold">
                K
              </div>
              <ChevronDown size={14} className="text-slate-400" />
            </button>

            {/* Profile Dropdown */}
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-100 py-1 z-[1200] animate-in fade-in zoom-in-95 duration-100">
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="font-bold text-[#010136]">Kunawut Wachirapunyawut</div>
                  <div className="text-xs text-slate-500 flex flex-col gap-0.5 mt-1">
                    <span>Administrator</span>
                    <span className="text-[#1f5df9] font-bold">{language === 'TH' ? `ทีม: ${currentTeamLabel}` : `Team: ${currentTeamLabel}`}</span>
                  </div>
                </div>
                <div className="py-1">
                   {/* Agent Management moved here */}
                  <button 
                    onClick={() => {
                        onNavigate('AGENT_LIST');
                        setActiveMenu('agent');
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Bot size={16} className="text-slate-400" /> {t.agentManagement}
                  </button>
                  <button className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2">
                    <Users size={16} className="text-slate-400" /> {t.userManagement}
                  </button>
                </div>
                <div className="border-t border-slate-100 py-1">
                  <div className="px-4 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider">{t.settings}</div>
                  <button 
                    onClick={() => {
                      onNavigate('SETTINGS_DOC_TYPE_MASTER');
                      setActiveMenu('settings_doc_type');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Settings size={16} className="text-slate-400" /> 
                    <span>{language === 'TH' ? 'ตั้งค่า Doc Type' : 'Doc Type Settings'}</span>
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('SETTINGS_MASTER_DATA');
                      setActiveMenu('settings_master_data');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Database size={16} className="text-slate-400" />
                    <span>{language === 'TH' ? 'ตั้งค่า Master data' : 'Master Data Settings'}</span>
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('SETTINGS_JOB_PRESET');
                      setActiveMenu('settings_job_preset');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Settings size={16} className="text-slate-400" />
                    <span>{language === 'TH' ? 'ตั้งค่าชุด Shipment เริ่มต้น' : 'Starting Shipment Set Settings'}</span>
                  </button>
                  {currentUserRole === UserRole.ADMIN && (
                    <button
                      onClick={() => {
                        onNavigate('SETTINGS_OCR_TUNING_TRACKING');
                        setActiveMenu('settings_ocr_tuning');
                        setProfileOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 flex items-center gap-2"
                    >
                      <ScanText size={16} className="text-slate-400" />
                      <span>{language === 'TH' ? 'ปรับการอ่านเอกสาร' : 'OCR Tuning Settings'}</span>
                    </button>
                  )}
                </div>
                <div className="border-t border-slate-100 py-1">
                  <div className="flex items-center justify-between px-4 py-2">
                     <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Globe size={16} className="text-slate-400" />
                        <span>{t.language}</span>
                     </div>
                     <div className="flex gap-1 text-xs bg-slate-100 rounded-[4px] p-0.5">
                         <button
                           onClick={() => onLanguageChange('EN')}
                           className={`px-2 py-1 rounded-[3px] transition-colors ${language === 'EN' ? 'bg-white shadow-sm text-sky-600 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
                         >EN</button>
                         <button
                           onClick={() => onLanguageChange('TH')}
                           className={`px-2 py-1 rounded-[3px] transition-colors ${language === 'TH' ? 'bg-white shadow-sm text-sky-600 font-bold' : 'text-slate-400 hover:text-slate-600'}`}
                         >TH</button>
                     </div>
                  </div>
                </div>
                {onTeamChange && (
                  <div className="border-t border-slate-100 py-1">
                    <div className="flex items-center justify-between gap-2 px-4 py-2">
                       <div className="flex items-center gap-2 text-sm text-slate-600 shrink-0">
                          <ArrowLeftRight size={16} className="text-slate-400" />
                          <span>{language === 'TH' ? 'สลับทีม' : 'Switch team'}</span>
                       </div>
                       <select
                         value={currentTeam}
                         onChange={(e) => onTeamChange(e.target.value)}
                         className="min-w-0 bg-slate-100 rounded-[4px] px-2 py-1 text-xs font-bold text-slate-600 outline-none focus:ring-2 focus:ring-[#1f5df9]/20 cursor-pointer"
                       >
                         {MOCK_TEAMS.map(team => (
                           <option key={team.value} value={team.value}>{team.label}</option>
                         ))}
                       </select>
                    </div>
                  </div>
                )}
                <div className="border-t border-slate-100 py-1">
                  <button className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2">
                    <LogOut size={16} /> {t.signOut}
                  </button>
                </div>
              </div>
            )}
          </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-4 bg-slate-50">
          {children}
        </main>
      </div>
    </div>
  );
};