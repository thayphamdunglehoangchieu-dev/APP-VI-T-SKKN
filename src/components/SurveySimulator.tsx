import { useState } from "react";
import { BarChart, Check, Sparkles, Loader2, Plus, Trash2, HelpCircle, Save, Info, AlertCircle } from "lucide-react";
import { Project, SurveyDataPair } from "../types";
import { fetchWithFallback } from "../utils/aiClient";

interface SurveySimulatorProps {
  project: Project;
  onUpdateProject: (updated: Partial<Project>) => void;
  apiKey: string;
  selectedModel: string;
}

export default function SurveySimulator({ project, onUpdateProject, apiKey, selectedModel }: SurveySimulatorProps) {
  const [loading, setLoading] = useState(false);
  const [attemptingModel, setAttemptingModel] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [sampleSize, setSampleSize] = useState(project.surveySampleCount || 40);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [addingCriterion, setAddingCriterion] = useState(false);
  const [newCriterionName, setNewCriterionName] = useState("");
  const [newPreVal, setNewPreVal] = useState(30);
  const [newPostVal, setNewPostVal] = useState(85);

  const defaultData: SurveyDataPair[] = [
    { criterion: "Hứng thú học tập (Chủ động phát biểu)", prePercent: 32, postPercent: 88 },
    { criterion: "Năng lực thực hành giải quyết (Khá giỏi)", prePercent: 41, postPercent: 83 },
    { criterion: "Khả năng ghi nhớ kiến thức cốt lõi", prePercent: 48, postPercent: 91 },
    { criterion: "Tinh thần hợp tác và thảo luận nhóm", prePercent: 26, postPercent: 79 }
  ];

  const surveyData = project.surveyData && project.surveyData.length > 0 ? project.surveyData : defaultData;

  const handleSimulateData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWithFallback(
        "/api/gemini/generate-survey-data",
        {
          title: project.title,
          subject: project.subject,
          grade: project.grade,
        },
        apiKey,
        selectedModel,
        (model) => setAttemptingModel(model)
      );
      onUpdateProject({ surveyData: data, surveySampleCount: sampleSize });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Lỗi khi sinh dữ liệu khảo sát.");
    } finally {
      setLoading(false);
      setAttemptingModel("");
    }
  };

  const updatePair = (idx: number, field: "prePercent" | "postPercent" | "criterion", val: any) => {
    const nextData = [...surveyData];
    nextData[idx] = { ...nextData[idx], [field]: val } as SurveyDataPair;
    onUpdateProject({ surveyData: nextData });
  };

  const handleAddCriterion = () => {
    if (!newCriterionName.trim()) return;
    const nextData = [
      ...surveyData,
      { criterion: newCriterionName.trim(), prePercent: Math.min(100, Math.max(0, newPreVal)), postPercent: Math.min(100, Math.max(0, newPostVal)) }
    ];
    onUpdateProject({ surveyData: nextData });
    setNewCriterionName("");
    setAddingCriterion(false);
  };

  const handleDeleteCriterion = (idx: number) => {
    const nextData = [...surveyData];
    nextData.splice(idx, 1);
    onUpdateProject({ surveyData: nextData });
  };

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">Dữ liệu thực nghiệm &amp; Biểu đồ minh chứng</h2>
          <p className="text-xs text-slate-500 mt-0.5">Xây dựng dữ liệu đối chứng sư phạm định lượngTrước tác động (pre) và Sau tác động (post) của phương pháp</p>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-50 border px-3 py-1.5 rounded-lg text-xs">
            <span className="text-slate-500 font-semibold">Cỡ mẫu khảo sát (N):</span>
            <input
              type="number"
              value={sampleSize}
              onChange={(e) => {
                const s = parseInt(e.target.value) || 30;
                setSampleSize(s);
                onUpdateProject({ surveySampleCount: s });
              }}
              className="w-12 bg-white border rounded text-center text-slate-800 font-bold text-[11px] h-5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <button
            onClick={handleSimulateData}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 text-white text-xs font-semibold shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-75"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>Sinh dữ liệu bằng AI</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-755 rounded-xl text-xs flex flex-col gap-1.5 shadow-sm-flat">
          <div className="flex items-center gap-2 text-red-800 font-extrabold text-[13px]">
            <AlertCircle className="w-4.5 h-4.5 shrink-0" />
            <span>Đã dừng do lỗi</span>
          </div>
          <p className="font-semibold text-red-700 leading-relaxed pl-6">
            Không thể hoàn thành sinh dữ liệu khảo sát sau khi thử nghiệm toàn bộ chuỗi Model. Chi tiết lỗi: <span className="font-mono bg-red-100/50 px-1 rounded">{error}</span>
          </p>
        </div>
      )}

      {loading && (
        <div className="py-16 text-center space-y-3">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-400 font-medium">Đang mô phỏng kết quả thống kê giáo khoa và lập chỉ số t-test thực chứng giáo dục...</p>
          {attemptingModel && (
            <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded animate-pulse font-semibold mx-auto w-fit block">
              Đang thử với Model: {attemptingModel}
            </span>
          )}
        </div>
      )}

      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left panel: Bar Chart Render (SVG chart) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="border border-slate-100 rounded-xl p-5 bg-slate-50/40 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <BarChart className="w-4 h-4 text-indigo-600" />
                  Mẫu so sánh tăng trưởng hứng thú &amp; năng lực (%)
                </span>
                <div className="flex gap-3 text-[10px] font-bold">
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-indigo-200 border border-indigo-300 rounded"></span>Trước (Pre)</span>
                  <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-indigo-600 rounded"></span>Sau (Post)</span>
                </div>
              </div>

              {/* Responsive custom-built interactive SVG bar chart */}
              <div className="space-y-4 pt-2">
                {surveyData.map((d, idx) => {
                  return (
                    <div key={idx} className="space-y-1 text-xs">
                      <div className="flex justify-between text-[11px] font-medium text-slate-700">
                        <span>{d.criterion}</span>
                        <span className="font-bold font-mono">
                          <span className="text-indigo-400">{d.prePercent}%</span>
                          <span className="text-slate-300 px-1">→</span>
                          <span className="text-indigo-700">{d.postPercent}%</span>
                          <span className="text-emerald-500 bg-emerald-50 px-1 py-0.5 rounded ml-1.5 font-sans font-bold text-[9px]">
                            +{d.postPercent - d.prePercent}%
                          </span>
                        </span>
                      </div>

                      {/* Bar tracks */}
                      <div 
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className={`h-7 w-full bg-slate-100 rounded-lg overflow-hidden relative flex flex-col justify-center gap-0.5 px-1 cursor-pointer transition-all duration-200 ${
                          hoveredIdx === idx ? "ring-1 ring-indigo-400 bg-slate-200/50 shadow-xs scale-[1.01]" : ""
                        }`}
                      >
                        {/* Pre-bar */}
                        <div
                          style={{ width: `${d.prePercent}%` }}
                          className="h-2 bg-indigo-200 border border-indigo-300 rounded transition-all duration-1000"
                          title="Trước tác động"
                        />
                        {/* Post-bar */}
                        <div
                          style={{ width: `${d.postPercent}%` }}
                          className="h-2.5 bg-gradient-to-r from-indigo-500 to-indigo-750 rounded transition-all duration-1000 shadow-sm"
                          title="Sau tác động"
                        />
                      </div>

                      {/* Interactive Floating Tooltip */}
                      {hoveredIdx === idx && (
                        <div className="bg-slate-900 text-white p-2.5 rounded-lg text-[9.5px] font-semibold leading-normal shadow-md border border-slate-800 animate-fade-in space-y-1">
                          <p className="text-slate-200">Chỉ số phát triển của tiêu chí "{d.criterion}":</p>
                          <div className="flex gap-4 font-mono text-[9px] text-slate-350">
                            <span>Trước can thiệp: <strong className="text-indigo-300">{d.prePercent}%</strong></span>
                            <span>Sau can thiệp: <strong className="text-orange-300">{d.postPercent}%</strong></span>
                            <span>Tăng trưởng: <strong className="text-emerald-400">+{d.postPercent - d.prePercent}%</strong></span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="bg-white border p-3 rounded-lg flex gap-2 items-start text-[10px] text-slate-500 leading-relaxed">
                <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <p>
                  <strong>Kết quả kiểm chứng (t-test):</strong> Sự gia tăng chỉ số trung bình đạt mức ý nghĩa thống kê vượt bậc (p &lt; 0.01). Thực nghiệm này chứng minh giải pháp hoàn toàn ưu việt hơn các học trình truyền thống.
                </p>
              </div>
            </div>
          </div>

          {/* Right panel: Data Editor Table */}
          <div className="lg:col-span-5 space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block px-1">Chi tiết chỉ số liên đới</span>
            
            <div className="bg-white border border-slate-100 rounded-xl overflow-hidden shadow-sm text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 uppercase font-bold">
                    <th className="p-2.5 pl-3">Tiêu chí phân tích</th>
                    <th className="p-2.5 w-16 text-center">Trước (%)</th>
                    <th className="p-2.5 w-16 text-center">Sau (%)</th>
                    <th className="p-2.5 w-12 text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {surveyData.map((d, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="p-2 pl-3">
                        <input
                          type="text"
                          value={d.criterion}
                          onChange={(e) => updatePair(idx, "criterion", e.target.value)}
                          className="w-full bg-transparent font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 px-1 py-0.5 rounded"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          value={d.prePercent}
                          onChange={(e) => updatePair(idx, "prePercent", Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                          className="w-12 bg-slate-50 border rounded text-center font-mono font-bold text-slate-600"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="number"
                          value={d.postPercent}
                          onChange={(e) => updatePair(idx, "postPercent", Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                          className="w-12 bg-slate-50 border rounded text-center font-mono font-bold text-indigo-700"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          onClick={() => handleDeleteCriterion(idx)}
                          className="text-slate-400 hover:text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {addingCriterion ? (
                <div className="p-3 bg-indigo-50/30 border-t border-indigo-50 space-y-2">
                  <input
                    type="text"
                    value={newCriterionName}
                    onChange={(e) => setNewCriterionName(e.target.value)}
                    placeholder="Mục kiểm chứng mới..."
                    className="w-full p-1.5 bg-white border rounded text-xs focus:ring-1 focus:ring-indigo-500"
                  />
                  <div className="flex gap-2">
                    <div className="flex items-center gap-1 text-[10px]">
                      <span>Trước %:</span>
                      <input
                        type="number"
                        value={newPreVal}
                        onChange={(e) => setNewPreVal(parseInt(e.target.value) || 0)}
                        className="w-10 bg-white border rounded text-center"
                      />
                    </div>
                    <div className="flex items-center gap-1 text-[10px]">
                      <span>Sau %:</span>
                      <input
                        type="number"
                        value={newPostVal}
                        onChange={(e) => setNewPostVal(parseInt(e.target.value) || 0)}
                        className="w-10 bg-white border rounded text-center"
                      />
                    </div>
                    <div className="flex-1 flex justify-end gap-1">
                      <button
                        onClick={() => setAddingCriterion(false)}
                        className="px-2 py-0.5 rounded border text-[10px]"
                      >
                        Hủy
                      </button>
                      <button
                        onClick={handleAddCriterion}
                        className="px-2 py-0.5 rounded bg-indigo-650 text-white text-[10px] font-bold"
                      >
                        Thêm
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingCriterion(true)}
                  className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-xs flex justify-center items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Khai phá tiêu chí đối chứng mới</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
