
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Users, TrendingUp, Target, Award, Calendar, 
  BarChart3, LayoutDashboard, RefreshCw, 
  BarChart, PieChart, Plus, X, Save, CheckCircle2, ClipboardList,
  Activity, Smartphone, Clock, UserCheck, CreditCard,
  Download, Upload, Share2, Copy, Database, Cloud, CloudOff, Loader2,
  AlertCircle
} from 'lucide-react';
import { mockStaffData } from './mockData';
import { StaffPerformance, MetricType, DailyData } from './types';
import { calculateSummary, formatCurrency } from './utils';
import KPICard from './components/KPICard';
import PerformanceChart from './components/PerformanceChart';

// ==========================================
// 指定のGAS URL
// ==========================================
const CLOUD_API_URL = 'https://script.google.com/macros/s/AKfycbwcJQm75WG8QIExq6_s9hKqwyb_QyUlnMaiFCaX0YdBX4_nD6-5N5LMfaY5Uk8ChLVn2Q/exec';

const ALL_STAFF_ID = 'all-staff-aggregate';
const STORAGE_KEY = 'sales_pro_dashboard_data_v1';

const App: React.FC = () => {
  const [allStaffData, setAllStaffData] = useState<StaffPerformance[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : mockStaffData;
  });

  const [selectedStaffId, setSelectedStaffId] = useState<string>(ALL_STAFF_ID);
  const [isInputModalOpen, setIsInputModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [showToast, setShowToast] = useState<{show: boolean, message: string, type: 'success' | 'error'}>({
    show: false, message: '', type: 'success'
  });
  const [isSyncing, setIsSyncing] = useState(false);

  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setShowToast({ show: true, message, type });
    setTimeout(() => setShowToast(prev => ({ ...prev, show: false })), 3000);
  };

  const handleFetchFromCloud = useCallback(async (isInitial = false) => {
    if (!CLOUD_API_URL) return;
    setIsSyncing(true);
    try {
      const response = await fetch(CLOUD_API_URL);
      if (!response.ok) throw new Error('Fetch failed');
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setAllStaffData(data);
        if (!isInitial) triggerToast('最新のチーム実績と同期しました');
      }
    } catch (e) {
      console.error('Cloud fetch failed', e);
      if (!isInitial) triggerToast('同期に失敗しました', 'error');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const handleSaveToCloud = async (silent = false) => {
    if (!CLOUD_API_URL) return;
    setIsSyncing(true);
    try {
      await fetch(CLOUD_API_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(allStaffData),
      });
      if (!silent) triggerToast('あなたの実績を全体に共有しました');
    } catch (e) {
      console.error(e);
      if (!silent) triggerToast('クラウドへの保存に失敗しました', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    handleFetchFromCloud(true);
  }, [handleFetchFromCloud]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allStaffData));
  }, [allStaffData]);

  const handleSaveData = (staffId: string, date: string, metrics: Partial<Record<MetricType, number>>) => {
    const newData = allStaffData.map(staff => {
      if (staff.id !== staffId) return staff;
      const existingDayIndex = staff.dailyData.findIndex(d => d.date === date);
      const newDailyData = [...staff.dailyData];
      if (existingDayIndex >= 0) {
        newDailyData[existingDayIndex] = { date, metrics: { ...newDailyData[existingDayIndex].metrics, ...metrics } };
      } else {
        newDailyData.push({ date, metrics });
        newDailyData.sort((a, b) => a.date.localeCompare(b.date));
      }
      return { ...staff, dailyData: newDailyData };
    });

    setAllStaffData(newData);
    setIsInputModalOpen(false);
    
    if (CLOUD_API_URL) {
      setTimeout(() => {
        if (window.confirm('この内容をクラウドに保存し、チーム全員に共有しますか？')) {
          handleSaveToCloud();
        } else {
          triggerToast('手元に保存しました（未同期）');
        }
      }, 500);
    } else {
      triggerToast('保存完了');
    }
  };

  const aggregateStaffData = useMemo(() => {
    const allDates = Array.from(new Set(allStaffData.flatMap(s => s.dailyData.map(d => d.date)))).sort() as string[];
    const combinedDailyData: DailyData[] = allDates.map(date => {
      const metrics: Partial<Record<MetricType, number>> = {};
      allStaffData.forEach(staff => {
        const dayData = staff.dailyData.find(d => d.date === date);
        if (dayData) {
          Object.keys(dayData.metrics).forEach(key => {
            const mKey = key as MetricType;
            metrics[mKey] = (metrics[mKey] || 0) + (dayData.metrics[mKey] || 0);
          });
        }
      });
      return { date, metrics };
    });
    return { id: ALL_STAFF_ID, name: '全員合算', dailyData: combinedDailyData };
  }, [allStaffData]);

  const selectedStaff = useMemo(() => {
    if (selectedStaffId === ALL_STAFF_ID) return aggregateStaffData;
    return allStaffData.find(s => s.id === selectedStaffId) || aggregateStaffData;
  }, [selectedStaffId, aggregateStaffData, allStaffData]);

  const stats = useMemo(() => calculateSummary(selectedStaff.dailyData), [selectedStaff]);

  const staffRankings = useMemo(() => {
    return allStaffData.map(staff => ({
      name: staff.name,
      ...calculateSummary(staff.dailyData)
    })).sort((a, b) => b.totalSales - a.totalSales);
  }, [allStaffData]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-20 font-sans text-slate-900 selection:bg-indigo-100">
      {/* Professional Header */}
      <header className="bg-white/90 border-b border-slate-200 sticky top-0 z-30 shadow-sm backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          {/* Logo Section - The requested branding update */}
          <div 
            className="flex items-center gap-3 cursor-pointer flex-shrink-0 group active:scale-95 transition-all" 
            onClick={() => setSelectedStaffId(ALL_STAFF_ID)}
          >
            <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-indigo-100 shadow-xl group-hover:bg-indigo-700 transition-colors">
              <LayoutDashboard size={20} className="sm:w-6 sm:h-6" />
            </div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-base sm:text-xl font-black tracking-tighter">Lyminal</span>
              <span className="text-base sm:text-xl font-light tracking-tighter text-indigo-600">SalesPRO</span>
            </div>
          </div>
          
          <div className="flex items-center gap-1.5 sm:gap-4 flex-shrink-0">
            <button 
              onClick={() => setIsSyncModalOpen(true)}
              className="p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all relative"
              title="同期"
            >
              <RefreshCw size={18} className={`sm:w-5 sm:h-5 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing && <span className="absolute top-2 right-2 w-2 h-2 bg-indigo-500 rounded-full animate-ping"></span>}
            </button>
            <button 
              onClick={() => setIsInputModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 sm:px-6 sm:py-3 bg-slate-900 text-white rounded-2xl text-xs sm:text-sm font-black hover:bg-slate-800 transition-all shadow-lg active:scale-95"
            >
              <Plus size={18} />
              <span className="hidden xs:inline uppercase tracking-widest">Post Metrics</span>
              <span className="xs:hidden">報告</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showToast.show && (
          <div className={`fixed top-20 right-4 z-50 ${showToast.type === 'success' ? 'bg-indigo-600' : 'bg-rose-600'} text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300`}>
            {showToast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
            <span className="font-bold text-sm">{showToast.message}</span>
          </div>
        )}

        {/* Staff Filter Tabs */}
        <div className="mb-8 overflow-x-auto pb-4 flex gap-2 sm:gap-3 scrollbar-hide no-scrollbar -mx-1 px-1">
          <button
            onClick={() => setSelectedStaffId(ALL_STAFF_ID)}
            className={`px-6 py-4 rounded-2xl border-2 transition-all flex items-center gap-3 whitespace-nowrap flex-shrink-0 ${
              selectedStaffId === ALL_STAFF_ID ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md' : 'border-transparent bg-white text-slate-500 shadow-sm hover:border-slate-100'
            }`}
          >
            <Users size={18} />
            <span className="font-black text-xs sm:text-sm">Team Overall</span>
          </button>
          {allStaffData.map(staff => (
            <button
              key={staff.id}
              onClick={() => setSelectedStaffId(staff.id)}
              className={`px-6 py-4 rounded-2xl border-2 transition-all flex items-center gap-3 whitespace-nowrap flex-shrink-0 ${
                selectedStaffId === staff.id ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md' : 'border-transparent bg-white text-slate-500 shadow-sm hover:border-slate-100'
              }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ${selectedStaffId === staff.id ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-400'}`}>
                {staff.name.charAt(0)}
              </div>
              <span className="font-bold text-xs sm:text-sm">{staff.name}</span>
            </button>
          ))}
        </div>

        {/* Dashboard Content */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <KPICard title="Total Sales" value={formatCurrency(stats.totalSales)} icon={<TrendingUp className="text-blue-600" size={18} />} color="border-blue-500" />
          <KPICard title="Responses" value={`${stats.totalResponses} pts`} icon={<Target className="text-orange-500" size={18} />} color="border-orange-500" />
          <KPICard title="CVR" value={`${stats.avgContractRate.toFixed(1)}%`} icon={<Award className="text-purple-600" size={18} />} color="border-purple-500" />
          <KPICard title="Productivity" value={formatCurrency(stats.avgProductivity)} icon={<BarChart3 className="text-emerald-600" size={18} />} color="border-emerald-500" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <PerformanceChart data={selectedStaff.dailyData} />
            
            {selectedStaffId === ALL_STAFF_ID && (
              <div className="bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-slate-100">
                <h3 className="text-lg font-black mb-6 flex items-center gap-3 uppercase tracking-widest text-slate-400">
                  <Award className="text-amber-400" size={24} />
                  Top Performers
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {staffRankings.slice(0, 4).map((staff, idx) => (
                    <div key={staff.name} className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl hover:bg-white border-2 border-transparent hover:border-indigo-50 transition-all group">
                      <div className="flex items-center gap-4">
                        <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black ${idx === 0 ? 'bg-amber-400 text-white' : 'bg-slate-200 text-slate-500'}`}>
                          {idx + 1}
                        </span>
                        <span className="font-black text-slate-800">{staff.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-black text-indigo-600">{formatCurrency(staff.totalSales)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Activity Log */}
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[500px] lg:h-[650px]">
            <div className="p-6 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
              <h3 className="font-black text-slate-900 flex items-center gap-3 text-xs uppercase tracking-widest">
                <Calendar size={18} className="text-indigo-500" />
                History Log
              </h3>
            </div>
            <div className="overflow-auto flex-grow px-2 scrollbar-thin">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-white z-10 shadow-sm">
                  <tr>
                    <th className="px-4 py-4 font-black text-[10px] text-slate-400 uppercase tracking-widest">Date</th>
                    <th className="px-4 py-4 font-black text-[10px] text-slate-400 uppercase tracking-widest text-right">Sales</th>
                    <th className="px-4 py-4 font-black text-[10px] text-slate-400 uppercase tracking-widest text-right">Cnt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {selectedStaff.dailyData.filter(d => Object.keys(d.metrics).length > 0).reverse().map((day, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-5">
                        <div className="font-black text-slate-800">{day.date.split('-').slice(1).join('/')}</div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Res: {day.metrics[MetricType.RESPONSE] || 0}</div>
                      </td>
                      <td className="px-4 py-5 text-right font-black text-indigo-600">{formatCurrency(day.metrics[MetricType.SALES] || 0)}</td>
                      <td className="px-4 py-5 text-right font-black text-emerald-600">{day.metrics[MetricType.CONTRACT] || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>

      {/* Sync Modal */}
      {isSyncModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-900 uppercase tracking-widest text-sm">Cloud Sync</h3>
              <button onClick={() => setIsSyncModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full"><X size={20} /></button>
            </div>
            <div className="p-10 space-y-6">
              <button 
                onClick={() => { handleSaveToCloud(); setIsSyncModalOpen(false); }}
                disabled={isSyncing}
                className="w-full py-6 bg-indigo-600 text-white rounded-3xl font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 disabled:bg-slate-200 flex items-center justify-center gap-4 transition-all active:scale-95"
              >
                {isSyncing ? <Loader2 className="animate-spin" /> : <Upload size={22} />}
                Share my stats
              </button>
              <button 
                onClick={() => { handleFetchFromCloud(); setIsSyncModalOpen(false); }}
                disabled={isSyncing}
                className="w-full py-6 bg-slate-100 text-slate-600 rounded-3xl font-black hover:bg-slate-200 disabled:text-slate-300 flex items-center justify-center gap-4 transition-all active:scale-95"
              >
                {isSyncing ? <Loader2 className="animate-spin" /> : <Download size={22} />}
                Fetch team stats
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Data Input Modal */}
      {isInputModalOpen && <DataInputModal staffList={allStaffData} onClose={() => setIsInputModalOpen(false)} onSave={handleSaveData} />}
    </div>
  );
};

const DataInputModal: React.FC<{ staffList: StaffPerformance[], onClose: () => void, onSave: any }> = ({ staffList, onClose, onSave }) => {
  const [staffId, setStaffId] = useState(staffList[0].id);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [metrics, setMetrics] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    Object.values(MetricType).forEach(type => initial[type] = '');
    return initial;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <div className="bg-white w-full max-w-2xl h-[95vh] flex flex-col rounded-[3rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-300">
        <div className="p-8 border-b flex justify-between items-center shrink-0">
          <h3 className="text-2xl font-black text-slate-900">Daily Metric Entry</h3>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-full transition-colors"><X size={24} /></button>
        </div>
        
        <form className="flex-grow overflow-y-auto p-8 sm:p-12 space-y-10 scrollbar-thin" onSubmit={(e) => e.preventDefault()}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Assign to</label>
              <select value={staffId} onChange={e => setStaffId(e.target.value)} className="w-full p-5 bg-slate-50 rounded-2xl font-black border-2 border-transparent focus:border-indigo-500 transition-all outline-none">
                {staffList.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Reporting Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full p-5 bg-slate-50 rounded-2xl font-black border-2 border-transparent focus:border-indigo-500 transition-all outline-none" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
             <div className="bg-indigo-50/50 p-6 rounded-[2rem] border-2 border-indigo-100">
                <label className="text-[10px] font-black text-indigo-600 block mb-3 uppercase tracking-widest flex items-center gap-2"><CreditCard size={14}/> Sales (¥)</label>
                <input type="number" value={metrics[MetricType.SALES]} onChange={e => setMetrics({...metrics, [MetricType.SALES]: e.target.value})} className="w-full bg-white p-5 rounded-2xl font-black text-2xl text-indigo-700 outline-none shadow-sm focus:ring-4 focus:ring-indigo-100 transition-all" placeholder="0" />
             </div>
             <div className="bg-amber-50/50 p-6 rounded-[2rem] border-2 border-amber-100">
                <label className="text-[10px] font-black text-amber-600 block mb-3 uppercase tracking-widest flex items-center gap-2"><Smartphone size={14}/> Responses</label>
                <input type="number" value={metrics[MetricType.RESPONSE]} onChange={e => setMetrics({...metrics, [MetricType.RESPONSE]: e.target.value})} className="w-full bg-white p-5 rounded-2xl font-black text-2xl text-amber-700 outline-none shadow-sm focus:ring-4 focus:ring-amber-100 transition-all" placeholder="0" />
             </div>
             <div className="bg-emerald-50/50 p-6 rounded-[2rem] border-2 border-emerald-100">
                <label className="text-[10px] font-black text-emerald-600 block mb-3 uppercase tracking-widest flex items-center gap-2"><UserCheck size={14}/> Contracts</label>
                <input type="number" value={metrics[MetricType.CONTRACT]} onChange={e => setMetrics({...metrics, [MetricType.CONTRACT]: e.target.value})} className="w-full bg-white p-5 rounded-2xl font-black text-2xl text-emerald-700 outline-none shadow-sm focus:ring-4 focus:ring-emerald-100 transition-all" placeholder="0" />
             </div>
          </div>

          <div className="space-y-6">
             <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3 ml-2">
               Process Details
               <div className="h-px bg-slate-100 flex-grow"></div>
             </h4>
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[MetricType.FACE_TO_FACE, MetricType.DECISION_MAKER, MetricType.TRUNK_CHECK, MetricType.DETAIL_CHECK].map(type => (
                  <div key={type} className="bg-white p-5 rounded-[1.5rem] border-2 border-slate-100 focus-within:border-indigo-200 transition-all">
                    <label className="text-[9px] font-black text-slate-400 block mb-2 uppercase tracking-tight">{type}</label>
                    <input type="number" value={metrics[type]} onChange={e => setMetrics({...metrics, [type]: e.target.value})} className="w-full bg-transparent font-black text-slate-900 outline-none text-xl" placeholder="0" />
                  </div>
                ))}
             </div>
          </div>
        </form>
        
        <div className="p-8 bg-slate-50 border-t shrink-0">
          <button 
            onClick={() => {
              const fm: Partial<Record<MetricType, number>> = {};
              Object.entries(metrics).forEach(([k, v]) => fm[k as MetricType] = Number(v) || 0);
              onSave(staffId, date, fm);
            }} 
            className="w-full py-6 bg-slate-900 text-white rounded-3xl font-black text-lg shadow-2xl hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-4"
          >
            <Save size={24} /> 
            Submit to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;
