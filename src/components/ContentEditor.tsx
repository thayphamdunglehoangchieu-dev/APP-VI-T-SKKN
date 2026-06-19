import { useState } from "react";
import { Edit2, Sparkles, Loader2, Eye, RefreshCw, FileText, CheckCircle, ChevronRight, HelpCircle, AlertCircle } from "lucide-react";
import { Project, ChapterOutline } from "../types";
import { fetchWithFallback } from "../utils/aiClient";

interface ContentEditorProps {
  project: Project;
  onUpdateProject: (updated: Partial<Project>) => void;
  apiKey: string;
  selectedModel: string;
}

export default function ContentEditor({ project, onUpdateProject, apiKey, selectedModel }: ContentEditorProps) {
  const [activeChapterId, setActiveChapterId] = useState<string>(project.outline?.[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [attemptingModel, setAttemptingModel] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  
  const [coWriting, setCoWriting] = useState(false);
  const [coWriteAttemptingModel, setCoWriteAttemptingModel] = useState<string>("");
  const [coWriteError, setCoWriteError] = useState<string | null>(null);
  
  const [coWriteResult, setCoWriteResult] = useState("");
  const [coWriteInput, setCoWriteInput] = useState("");
  const [coWriteAction, setCoWriteAction] = useState("formalize");
  const [referenceDoc, setReferenceDoc] = useState("Sách giáo khoa bộ Kết nối tri thức");
  const [isEditing, setIsEditing] = useState(true);

  const activeChapter = project.outline?.find((ch) => ch.id === activeChapterId) || project.outline?.[0];

  const handleGenerateChapterContent = async () => {
    if (!activeChapter) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWithFallback(
        "/api/gemini/generate-chapter-content",
        {
          title: project.title,
          subject: project.subject,
          grade: project.grade,
          educationStandard: project.educationStandard,
          chapterTitle: activeChapter.title,
          chapterNumber: activeChapter.chapterNumber,
          subSections: activeChapter.subSections,
          previousChaptersInfo: referenceDoc,
          referenceDocs: project.referenceDocs || [],
        },
        apiKey,
        selectedModel,
        (model) => setAttemptingModel(model)
      );

      updateChapterContent(activeChapter.id, data.content, "completed");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Lỗi khi tạo nội dung chương.");
      updateChapterContent(activeChapter.id, activeChapter.content || "", "error");
    } finally {
      setLoading(false);
      setAttemptingModel("");
    }
  };

  const updateChapterContent = (chapterId: string, content: string, status?: "draft" | "writing" | "completed" | "error") => {
    if (!project.outline) return;
    const nextOutline = project.outline.map((ch) => {
      if (ch.id === chapterId) {
        return {
          ...ch,
          content,
          status: status || ch.status,
          wordCount: content.split(/\s+/).filter(Boolean).length,
        };
      }
      return ch;
    });
    onUpdateProject({ outline: nextOutline });
  };

  const handleCoWrite = async () => {
    if (!coWriteInput.trim()) return;
    setCoWriting(true);
    setCoWriteError(null);
    try {
      const data = await fetchWithFallback(
        "/api/gemini/co-write",
        {
          action: coWriteAction,
          text: coWriteInput,
          contextInstruction: `Áp dụng hoàn cảnh môn học ${project.subject} và khối lớp ${project.grade}`,
          referenceDocs: project.referenceDocs || [],
        },
        apiKey,
        selectedModel,
        (model) => setCoWriteAttemptingModel(model)
      );

      setCoWriteResult(data.result);
    } catch (err: any) {
      console.error(err);
      setCoWriteError(err.message || "Lỗi khi chạy co-write.");
      setCoWriteResult("Chưa hoàn thành co-write, đã dừng do lỗi...");
    } finally {
      setCoWriting(false);
      setCoWriteAttemptingModel("");
    }
  };

  const applyCoWriteResult = () => {
    if (!activeChapter || !coWriteResult) return;
    const appended = activeChapter.content
      ? activeChapter.content + "\n\n" + coWriteResult
      : coWriteResult;
    updateChapterContent(activeChapter.id, appended, "completed");
    setCoWriteInput("");
    setCoWriteResult("");
  };

  if (!project.outline || project.outline.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-8 text-center space-y-3">
        <FileText className="w-12 h-12 text-slate-300 mx-auto" />
        <h3 className="font-semibold text-slate-700 text-sm">Chưa có chương trình lập sẵn</h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">Vui lòng hoàn thiện "Bước 2: Thiết kế &amp; Quy hoạch" để khởi tạo các chương trước khi biên soạn.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Subject details bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200/60 shadow-sm px-4 py-3 rounded-xl text-xs">
        <div className="flex items-center gap-3">
          <span className="font-bold text-slate-700">Tài liệu tham khảo chuyên ngành:</span>
          <select
            value={referenceDoc}
            onChange={(e) => setReferenceDoc(e.target.value)}
            className="bg-white border rounded px-2 py-1 text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="Sách giáo khoa bộ Kết nối tri thức với cuộc sống">SGK Kết nối tri thức với cuộc sống</option>
            <option value="Sách giáo khoa bộ Chân trời sáng tạo">SGK Chân trời sáng tạo</option>
            <option value="Sách giáo khoa bộ Cánh Diều">SGK Cánh Diều</option>
            <option value="Công văn 5512/BGDĐT về cấu trúc bài dạy">Tiêu chuẩn Công văn 5512/BGDĐT</option>
          </select>
        </div>
        <div className="text-[11px] text-indigo-700 font-medium bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-lg">
          Trợ lý AI bám sát dữ liệu: <strong>{referenceDoc}</strong>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left selector: Chapter navigation */}
        <div className="lg:col-span-3 space-y-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide px-1">Danh sách chương ({project.outline.length})</span>
          <div className="space-y-1">
            {project.outline.map((ch) => {
              const isActive = activeChapter?.id === ch.id;
              const hasContent = ch.content && ch.content.length > 50;

              return (
                <button
                  key={ch.id}
                  onClick={() => setActiveChapterId(ch.id)}
                  className={`w-full text-left p-3 rounded-xl border transition flex flex-col gap-1 cursor-pointer ${
                    isActive
                      ? "border-indigo-200 bg-indigo-50/50 text-indigo-900"
                      : "border-slate-100 bg-white hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full text-[10px] font-bold">
                    <span className="text-indigo-600 pr-2">{ch.chapterNumber}</span>
                    <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${
                      ch.status === "error"
                        ? "bg-red-50 text-red-750 border border-red-100 animate-pulse"
                        : hasContent
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                          : "bg-amber-50 text-amber-700 border border-amber-100"
                    }`}>
                      {ch.status === "error" ? "Đã dừng do lỗi" : hasContent ? "Hoàn thành" : "Nháp"}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold leading-tight line-clamp-2 uppercase">
                    {ch.title}
                  </span>
                  {ch.wordCount ? (
                    <span className="text-[9px] text-slate-400 mt-1 font-mono">
                      {ch.wordCount} từ
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Detailed Markdown Editor */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 flex flex-col space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[9px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md">
                  {activeChapter?.chapterNumber}
                </span>
                <h3 className="text-xs font-bold text-slate-800 uppercase mt-1 leading-tight line-clamp-1">
                  {activeChapter?.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {/* Mode toggle */}
                <span className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                  <button
                    onClick={() => setIsEditing(true)}
                    className={`p-1 rounded-md text-xs font-medium cursor-pointer transition ${
                      isEditing ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setIsEditing(false)}
                    className={`p-1 rounded-md text-xs font-medium cursor-pointer transition ${
                      !isEditing ? "bg-white text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </span>

                <button
                  onClick={handleGenerateChapterContent}
                  disabled={loading}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-75"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Viết chi tiết bằng AI</span>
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
                  Không thể hoàn thành biên soạn nội dung chương sau khi thử nghiệm toàn bộ chuỗi Model. Chi tiết lỗi: <span className="font-mono bg-red-100/50 px-1 rounded">{error}</span>
                </p>
              </div>
            )}

            {loading ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-3">
                <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
                <p className="text-xs text-slate-500 font-semibold text-center max-w-sm sm:max-w-md">
                  Gemini đang nghiên cứu đổi mới, sinh văn bản học thuật chi tiết bám sát giáo án và dữ liệu {referenceDoc}...
                </p>
                {attemptingModel && (
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded animate-pulse font-semibold">
                    Đang thử với Model: {attemptingModel}
                  </span>
                )}
              </div>
            ) : (
              <div className="min-h-[450px] flex flex-col">
                {isEditing ? (
                  <textarea
                    value={activeChapter?.content || ""}
                    onChange={(e) => updateChapterContent(activeChapter?.id || "", e.target.value)}
                    placeholder="Chưa có nội dung chi tiết. Vui lòng bấm 'Viết chi tiết bằng AI' để tự động lập văn bản hoàn mỹ hoặc tự biên soạn..."
                    className="w-full flex-grow p-3 bg-slate-50/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs font-sans leading-relaxed resize-none"
                  />
                ) : (
                  <div className="w-full flex-grow p-4 bg-white border border-slate-100 rounded-xl prose prose-slate max-w-none text-xs leading-relaxed overflow-y-auto max-h-[500px]">
                    {activeChapter?.content ? (
                      <div className="space-y-4 text-slate-700 whitespace-pre-line font-serif leading-loose">
                        {activeChapter.content}
                      </div>
                    ) : (
                      <p className="text-slate-400 italic text-center py-12">Nội dung chương trống. Hãy kích hoạt soạn thảo.</p>
                    )}
                  </div>
                )}
                {activeChapter?.content ? (
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 font-mono border-t border-slate-100 pt-2 shrink-0">
                    <span>Sáng kiến sư phạm 2026</span>
                    <span>~{activeChapter.content.split(/\s+/).filter(Boolean).length} từ</span>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Right side: AI Co-Writer Toolkit Action Board */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-4 space-y-3">
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
              <Sparkles className="w-4 h-4 text-orange-500 hover:animate-bounce" />
              <h4 className="text-xs font-bold text-slate-800">Trợ lý hiệu chỉnh &amp; Co-Writer</h4>
            </div>

            <div className="space-y-3">
              <p className="text-[10px] text-slate-500 leading-relaxed">
                Nhập ý kiến thô hoặc dán đoạn văn cần nâng cấp phong cách sư phạm vào ô dưới đây:
              </p>

              <textarea
                value={coWriteInput}
                onChange={(e) => setCoWriteInput(e.target.value)}
                placeholder="Ví dụ: Học sinh tham gia trò chơi thấy rất vui và học toán nhanh hơn..."
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed h-28 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 block">Chọn hành vụ sư phạm AI</label>
                <div className="grid grid-cols-1 gap-1">
                  {[
                    { label: "Chuyên môn hóa từ ngữ sư phạm", value: "formalize", desc: "Đổi thành văn phong học thuật cao cấp" },
                    { label: "Ứng dụng mở rộng lý luận", value: "expand", desc: "Bổ sung lập luận thực chứng khoa học" },
                    { label: "Tóm tắt súc tích bộc lộ", value: "shorten", desc: "Lọc gọn lấy ý cốt lõi" }
                  ].map((act) => (
                    <label
                      key={act.value}
                      className={`flex items-center gap-2 p-1.5 rounded-lg border text-left cursor-pointer transition ${
                        coWriteAction === act.value
                          ? "border-orange-200 bg-orange-50/40 text-orange-950 font-semibold"
                          : "border-slate-50 hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      <input
                        type="radio"
                        name="coWriteAction"
                        value={act.value}
                        checked={coWriteAction === act.value}
                        onChange={() => setCoWriteAction(act.value)}
                        className="sr-only"
                      />
                      <div className="text-[10px] leading-tight">
                        <span className="block">{act.label}</span>
                        <span className="text-[8px] text-slate-400 font-normal">{act.desc}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={handleCoWrite}
                disabled={coWriting || !coWriteInput.trim()}
                className="w-full py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shadow-sm transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                {coWriting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Hiệu biến đổi bằng AI</span>
              </button>

              {coWriting && coWriteAttemptingModel && (
                <span className="text-[9px] bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded animate-pulse font-semibold block text-center">
                  Đang thử với Model: {coWriteAttemptingModel}
                </span>
              )}

              {coWriteError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-750 rounded-lg text-[10px] flex flex-col gap-1 shadow-sm-flat">
                  <div className="flex items-center gap-1 font-bold text-red-800">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Đã dừng do lỗi</span>
                  </div>
                  <span className="font-mono bg-red-100/50 px-1 rounded leading-normal">{coWriteError}</span>
                </div>
              )}

              {coWriteResult && (
                <div className="bg-orange-50/50 border border-orange-100 p-3 rounded-lg space-y-2">
                  <span className="text-[9px] font-bold text-orange-850">KẾT QUẢ HIỆU BIẾN:</span>
                  <p className="text-[11px] text-slate-700 italic leading-relaxed whitespace-pre-wrap">
                    {coWriteResult}
                  </p>
                  <button
                    onClick={applyCoWriteResult}
                    className="w-full py-1 rounded bg-orange-500 hover:bg-orange-600 text-white text-[10px] font-bold cursor-pointer transition text-center"
                  >
                    Chèn vào chân chương soạn thảo
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
