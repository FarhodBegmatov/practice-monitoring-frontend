import { useEffect, useState } from 'react';
import api from '../api/axios';
import {
  X,
  CheckCircle2,
  UserMinus,
  Loader2,
  Calendar,
  Briefcase,
  TrendingUp,
  Paperclip,
  Clock,
  AlertCircle,
  User,
  ExternalLink
} from 'lucide-react';

interface ActivityLog {
  description: string;
  file_url: string | null;
  created_at: string;
}

interface DayRecord {
  date?: string;
  check_in: string | null;
  check_out: string | null;
  status: 'present' | 'absent';
  task_status: 'completed' | 'pending';
  activity_logs: ActivityLog[];
}

interface OverallStats {
  present_count: number;
  absent_count: number;
  task_count: number;
}

interface StudentBasic {
  id: number;
  name: string;
  email: string;
  phone?: string;
  group?: { id: number; name: string };
}

interface Props {
  student: StudentBasic;
  onClose: () => void;
}

const getFullUrl = (path: string | null) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `http://localhost:8000${path.startsWith('/') ? path : '/' + path}`;
};

const StudentStatsModal = ({ student, onClose }: Props) => {
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<DayRecord[]>([]);
  const [overall, setOverall] = useState<OverallStats | null>(null);
  const [totalDays, setTotalDays] = useState(0);
  const [activeDay, setActiveDay] = useState<number | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      if (!student.group?.id) { setLoading(false); return; }
      try {
        const res = await api.get(`/attendance/daily/${student.group.id}`);
        const payload = res.data?.data;

        // daily_records - filter only this student
        const daily: DayRecord[] = (payload?.daily_records || []).filter(
          (r: any) => r.id === student.id || r.name === student.name
        );
        setRecords(daily);

        // overall stats
        const ov = payload?.overall_stats;
        if (ov) {
          setTotalDays(ov.overview?.total_required_days || 0);
          const st = ov.students?.find((s: any) => s.id === student.id);
          if (st) setOverall(st);
        }
      } catch (err) {
        console.error('Stats yuklashda xato:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [student]);

  const presentCount = overall?.present_count ?? records.filter(r => r.status === 'present').length;
  const absentCount = overall?.absent_count ?? records.filter(r => r.status === 'absent').length;
  const taskCount = overall?.task_count ?? records.filter(r => r.task_status === 'completed').length;
  const attendancePct = totalDays > 0 ? Math.min(Math.round((presentCount / totalDays) * 100), 100) : 0;
  const completionPct = presentCount > 0 ? Math.min(Math.round((taskCount / presentCount) * 100), 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative z-10 w-full max-w-xl h-full bg-white shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300 flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-700 rounded-2xl flex items-center justify-center font-black text-xl shadow-sm">
              {student.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-900 leading-tight">{student.name}</h2>
              <p className="text-xs text-gray-400 font-medium flex items-center gap-1">
                <User size={11} /> {student.email}
                {student.group && <span className="ml-2 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-bold">{student.group.name}</span>}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 rounded-xl transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Loader2 size={40} className="animate-spin text-indigo-500 mx-auto mb-3" />
              <p className="text-gray-400 font-medium text-sm">Statistika yuklanmoqda...</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 px-8 py-6 space-y-8">

            {/* Summary Cards */}
            <div>
              <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Umumiy ko'rsatkichlar</h3>
              <div className="grid grid-cols-2 gap-4">
                {/* Attendance % */}
                <div className="col-span-2 bg-linear-to-br from-indigo-500 to-blue-600 p-5 rounded-3xl text-white relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl" />
                  <p className="text-indigo-100 text-xs font-bold uppercase tracking-wider mb-1">Davomat foizi</p>
                  <div className="flex items-end gap-2 mb-3">
                    <span className="text-4xl font-black">{attendancePct}%</span>
                    <span className="mb-1 text-indigo-200 font-bold">{presentCount} / {totalDays} kun</span>
                  </div>
                  <div className="w-full bg-white/20 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${attendancePct >= 80 ? 'bg-green-300' : attendancePct >= 50 ? 'bg-yellow-300' : 'bg-red-300'}`}
                      style={{ width: `${attendancePct}%` }}
                    />
                  </div>
                </div>

                <div className="bg-green-50 p-5 rounded-3xl border border-green-100">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 size={18} className="text-green-500" />
                    <span className="text-xs font-black text-green-600 uppercase tracking-wider">Kelgan</span>
                  </div>
                  <p className="text-3xl font-black text-green-700">{presentCount}</p>
                  <p className="text-xs text-green-400 font-medium mt-1">kun</p>
                </div>

                <div className="bg-red-50 p-5 rounded-3xl border border-red-100">
                  <div className="flex items-center gap-2 mb-2">
                    <UserMinus size={18} className="text-red-400" />
                    <span className="text-xs font-black text-red-500 uppercase tracking-wider">Kelmagan</span>
                  </div>
                  <p className="text-3xl font-black text-red-600">{absentCount}</p>
                  <p className="text-xs text-red-300 font-medium mt-1">kun</p>
                </div>

                <div className="bg-purple-50 p-5 rounded-3xl border border-purple-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Briefcase size={18} className="text-purple-500" />
                    <span className="text-xs font-black text-purple-600 uppercase tracking-wider">Topshiriqlar</span>
                  </div>
                  <p className="text-3xl font-black text-purple-700">{taskCount}</p>
                  <p className="text-xs text-purple-300 font-medium mt-1">ta yuklangan</p>
                </div>

                <div className="bg-amber-50 p-5 rounded-3xl border border-amber-100">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp size={18} className="text-amber-500" />
                    <span className="text-xs font-black text-amber-600 uppercase tracking-wider">Ijro foizi</span>
                  </div>
                  <p className="text-3xl font-black text-amber-700">{completionPct}%</p>
                  <p className="text-xs text-amber-300 font-medium mt-1">topshiriq</p>
                </div>
              </div>
            </div>

            {/* Bugungi holat */}
            {records.length > 0 && (
              <div>
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Bugungi holat</h3>
                {records.map((rec, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-3xl border border-gray-100 overflow-hidden">
                    {/* Top row */}
                    <div className="flex items-center justify-between px-6 py-4">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full" />
                          <span className="text-xs font-black text-gray-600">Keldi:</span>
                          <span className="text-xs font-bold text-green-600">{rec.check_in ? rec.check_in.substring(0, 5) : '—'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-orange-400 rounded-full" />
                          <span className="text-xs font-black text-gray-600">Ketdi:</span>
                          <span className="text-xs font-bold text-orange-500">{rec.check_out ? rec.check_out.substring(0, 5) : '—'}</span>
                        </div>
                      </div>

                      {rec.status === 'present' && rec.task_status === 'completed' ? (
                        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-[10px] font-black uppercase">✓ Bajarildi</span>
                      ) : rec.status === 'present' ? (
                        <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-[10px] font-black uppercase">⏳ Topshiriq yo'q</span>
                      ) : (
                        <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-[10px] font-black uppercase">✗ Kelmadi</span>
                      )}
                    </div>

                    {/* Activity logs */}
                    {rec.activity_logs.length > 0 && (
                      <div className="border-t border-gray-100 px-6 py-4 space-y-3">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Topshiriqlar ({rec.activity_logs.length})</p>
                        {rec.activity_logs.map((log, li) => (
                          <div
                            key={li}
                            onClick={() => setActiveDay(activeDay === li ? null : li)}
                            className="cursor-pointer bg-white rounded-2xl p-4 border border-gray-100 hover:border-indigo-200 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <p className={`text-sm text-gray-700 font-medium leading-snug ${activeDay === li ? '' : 'line-clamp-2'}`}>
                                {log.description}
                              </p>
                              {log.file_url && (
                                <a
                                  href={getFullUrl(log.file_url)}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={e => e.stopPropagation()}
                                  className="shrink-0 p-1.5 text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors"
                                  title="Faylni ko'rish"
                                >
                                  <ExternalLink size={14} />
                                </a>
                              )}
                            </div>
                            <div className="flex items-center gap-3 mt-2">
                              <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                <Clock size={10} /> {log.created_at}
                              </span>
                              {log.file_url && (
                                <span className="text-[10px] text-indigo-400 flex items-center gap-1">
                                  <Paperclip size={10} /> Fayl biriktirilgan
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* No group */}
            {!student.group && (
              <div className="flex flex-col items-center justify-center py-16 text-gray-300 gap-3">
                <AlertCircle size={40} />
                <p className="font-bold text-sm">Guruh biriktirilmagan</p>
                <p className="text-xs text-center">Statistikani ko'rish uchun talabaga guruh biriktiring</p>
              </div>
            )}

            {/* No records today but has group */}
            {student.group && records.length === 0 && !loading && (
              <div className="flex flex-col items-center justify-center py-12 text-gray-300 gap-3">
                <Calendar size={40} />
                <p className="font-bold text-sm">Bugungi ma'lumot yo'q</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentStatsModal;
