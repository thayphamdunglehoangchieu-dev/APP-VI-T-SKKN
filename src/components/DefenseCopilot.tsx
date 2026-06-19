import { useState } from "react";
import { AlertTriangle, Sparkles, Loader2, CheckCircle2, ShieldCheck, HelpCircle, ArrowRight, ShieldAlert, AlertCircle } from "lucide-react";
import { Project, DefenseQuestion, PlagiarismResult } from "../types";
import { fetchWithFallback } from "../utils/aiClient";

interface DefenseCopilotProps {
  project: Project;
  onUpdateProject: (updated: Partial<Project>) => void;
  apiKey: string;
  selectedModel: string;
}

export default function DefenseCopilot({ project, onUpdateProject, apiKey, selectedModel }: DefenseCopilotProps) {
  const [loading, setLoading] = useState(false);
  const [attemptingModel, setAttemptingModel] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const triggerAuditAndBoard = async () => {
    setLoading(true);
    setError(null);
    try {
      // Collect brief text from chapters for context if written
      const chapterSummaries = project.outline?.map((ch) => `${ch.title}: ${ch.content.slice(0, 200)}`).join("\n") || "";

      const data = await fetchWithFallback(
        "/api/gemini/plagiarism-and-board",
        {
          title: project.title,
          subject: project.subject,
          grade: project.grade,
          coreContentSummary: chapterSummaries,
          referenceDocs: project.referenceDocs || [],
        },
        apiKey,
        selectedModel,
        (model) => setAttemptingModel(model)
      );

      onUpdateProject({
        plagiarismReport: data.plagiarism,
        defenseQuestions: data.defenseQuestions,
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Lỗi khi chạy thẩm định học thuật.");
    } finally {
      setLoading(false);
      setAttemptingModel("");
    }
  };

  const hasReport = project.plagiarismReport && project.defenseQuestions;

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-800">Thẩm định học thuật &amp; Phản biện hội đồng</h2>
          <p className="text-xs text-slate-500 mt-0.5">Giả lập hội đồng chất vấn trực diện phương pháp và tầm soát tỉ lệ trùng lắp khoa học sư phạm</p>
        </div>
        <button
          onClick={triggerAuditAndBoard}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-500 to-indigo-650 hover:from-red-600 hover:to-indigo-750 text-white text-xs font-semibold shadow-md transition flex items-center gap-1.5 cursor-pointer disabled:opacity-75"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{hasReport ? "Tầm soát & Phản biện lại" : "Khởi động thẩm định AI"}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-755 rounded-xl text-xs flex flex-col gap-1.5 shadow-sm-flat">
          <div className="flex items-center gap-2 text-red-800 font-extrabold text-[13px]">
            <AlertCircle className="w-4.5 h-4.5 shrink-0" />
            <span>Đã dừng do lỗi</span>
          </div>
          <p className="font-semibold text-red-700 leading-relaxed pl-6">
            Không thể hoàn thành thẩm định học thuật sau khi thử nghiệm toàn bộ chuỗi Model. Chi tiết lỗi: <span className="font-mono bg-red-100/50 px-1 rounded">{error}</span>
          </p>
        </div>
      )}

      {loading && (
        <div className="py-16 text-center space-y-3">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs text-slate-400 font-semibold">AI đang rà soát dữ liệu đối đối chiếu, phân tích cú pháp sáng kiến và thiết kề kịch bản hội đồng...</p>
          {attemptingModel && (
            <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded animate-pulse font-semibold mx-auto w-fit block">
              Đang thử với Model: {attemptingModel}
            </span>
          )}
        </div>
      )}

      {!loading && !hasReport && (
        <div className="p-10 border border-dashed border-slate-200 rounded-xl bg-slate-50/50 text-center space-y-3">
          <ShieldCheck className="w-12 h-12 text-slate-400 mx-auto" />
          <h3 className="font-semibold text-slate-700 text-sm">Đề tài chưa được thẩm định chống trùng lắp</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Chúng tôi sẽ quét dọn các cú pháp đạo văn sư phạm thông dụng, bảo chứng chỉ số trùng dưới 10% an toàn kèm theo kịch bản ứng phó trước hội đồng.
          </p>
          <button
            onClick={triggerAuditAndBoard}
            className="px-5 py-2 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition shadow-sm"
          >
            <Sparkles className="w-4 h-4" />
            <span>Thẩm định ngay lập tức</span>
          </button>
        </div>
      )}

      {!loading && hasReport && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left panel: Plagiarism Report */}
          <div className="lg:col-span-5 space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block px-1">Chỉ số trùng lắp văn phong</span>

            <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span className="text-xs font-bold text-slate-700">Tỉ lệ trùng lắp chéo</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-extrabold text-emerald-600 font-mono">
                    {project.plagiarismReport?.similarityScore}%
                  </span>
                  <span className="block text-[8px] text-emerald-600 font-semibold uppercase tracking-wider">Độc bản ~{100 - (project.plagiarismReport?.similarityScore || 0)}%</span>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 bg-white p-3 rounded-lg border leading-relaxed">
                {project.plagiarismReport?.overallReview}
              </div>

              {/* Alert passages */}
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block">Ghi chú cú pháp trùng lắp và định hướng</span>
                {project.plagiarismReport?.flaggedPassages.map((ps, idx) => (
                  <div key={idx} className="bg-white border rounded-lg p-3 text-xs space-y-1.5 shadow-sm-flat">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-rose-600 flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        Tương đồng {ps.matchPercent}%
                      </span>
                      <span className="text-slate-400 max-w-[150px] truncate" title={ps.source}>
                        Nguồn: {ps.source}
                      </span>
                    </div>
                    <p className="text-[10.5px] italic text-slate-600 bg-slate-50 p-1.5 rounded border border-dashed">
                      "...{ps.text}..."
                    </p>
                    <p className="text-[10px] text-slate-500">
                      <strong>Gợi ý gỡ cú pháp:</strong> {ps.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right panel: Defensive QA Board */}
          <div className="lg:col-span-7 space-y-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block px-1">Cẩm nang đối thoại trước hội đồng</span>

            <div className="space-y-4">
              {project.defenseQuestions?.map((q, idx) => (
                <div key={q.id} className="border border-slate-100 rounded-xl p-5 bg-white shadow-sm space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[10px] font-extrabold text-indigo-700 shrink-0 mt-0.5 font-mono">
                      {idx + 1}
                    </span>
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-800 leading-relaxed">
                        {q.question}
                      </h4>
                      <p className="text-[10px] text-amber-600 bg-amber-50 rounded px-2 py-0.5 inline-block font-medium">
                        Ý đồ chất vấn: <strong>{q.intent}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="pl-7 bg-slate-50/50 p-3 rounded-lg border border-slate-100 space-y-1 text-xs">
                    <span className="text-[9px] font-bold text-indigo-750 block uppercase tracking-wider">Cách phản xạ thông minh:</span>
                    <p className="text-slate-700 leading-relaxed italic">
                      "{q.suggestedAnswer}"
                    </p>
                  </div>

                  <div className="pl-7 text-[10px] text-emerald-700 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <span>{q.scoreImpact}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
