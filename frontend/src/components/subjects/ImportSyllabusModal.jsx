import { useState } from "react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import api from "../../utils/api";
import useToastStore from "../../stores/toastStore";
import { Brain, FileText, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import IconSymbol from "../ui/IconSymbol.jsx";

const ImportSyllabusModal = ({ isOpen, onClose, onSuccess }) => {
  // Mode tabs: 'text' | 'pdf'
  const [activeTab, setActiveTab] = useState("text");

  // Inputs
  const [pastedText, setPastedText] = useState("");
  const [pdfFile, setPdfFile] = useState(null);

  // Workflow steps: 'input' | 'loading' | 'preview'
  const [step, setStep] = useState("input");
  const [parsedData, setParsedData] = useState([]); // Array of subjects with tasks
  const [saving, setSaving] = useState(false);

  const addToast = useToastStore((s) => s.addToast);

  const handleReset = () => {
    setActiveTab("text");
    setPastedText("");
    setPdfFile(null);
    setStep("input");
    setParsedData([]);
    setSaving(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleParse = async (e) => {
    e.preventDefault();

    if (activeTab === "text" && pastedText.trim().length < 20) {
      addToast(
        "Please paste at least 20 characters of syllabus text.",
        "error",
      );
      return;
    }

    if (activeTab === "pdf" && !pdfFile) {
      addToast("Please select a PDF file to upload.", "error");
      return;
    }

    if (activeTab === "pdf" && pdfFile.size > 5 * 1024 * 1024) {
      addToast("PDF files must be 5MB or smaller.", "error");
      return;
    }

    if (activeTab === "pdf" && pdfFile.type !== "application/pdf") {
      addToast("Please select a valid PDF file.", "error");
      return;
    }

    setStep("loading");

    try {
      let response;
      if (activeTab === "text") {
        response = await api.post("/api/syllabus/parse-text", {
          text: pastedText.trim(),
        });
      } else {
        const formData = new FormData();
        formData.append("pdf", pdfFile);
        response = await api.post("/api/syllabus/parse-pdf", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      const subjects = response.data.data?.subjects;
      if (response.data.success && Array.isArray(subjects) && subjects.length) {
        setParsedData(subjects);
        setStep("preview");
        addToast("Syllabus processed by AI!", "success");
      } else {
        addToast("AI returned no usable subjects. Try again.", "error");
        setStep("input");
      }
    } catch (err) {
      const msg =
        err.response?.data?.error || "Failed to process syllabus. Try again.";
      addToast(msg, "error");
      setStep("input");
    }
  };

  // Preview modification helpers
  const handleSubjectNameChange = (sIdx, name) => {
    const updated = [...parsedData];
    updated[sIdx].name = name;
    setParsedData(updated);
  };

  const handleRemoveSubject = (sIdx) => {
    setParsedData(parsedData.filter((_, idx) => idx !== sIdx));
  };

  const handleTaskChange = (sIdx, tIdx, val) => {
    const updated = [...parsedData];
    updated[sIdx].tasks[tIdx] = val;
    setParsedData(updated);
  };

  const handleRemoveTask = (sIdx, tIdx) => {
    const updated = [...parsedData];
    updated[sIdx].tasks = updated[sIdx].tasks.filter((_, idx) => idx !== tIdx);
    setParsedData(updated);
  };

  const handleAddTask = (sIdx) => {
    const updated = [...parsedData];
    updated[sIdx].tasks.push("New custom revision task");
    setParsedData(updated);
  };

  // Bulk save
  const handleSaveAll = async () => {
    const validData = parsedData
      .filter(
        (subject) =>
          typeof subject.name === "string" &&
          subject.name.trim() &&
          Array.isArray(subject.tasks),
      )
      .map((subject) => ({
        ...subject,
        name: subject.name.trim(),
        tasks: subject.tasks
          .filter((task) => typeof task === "string")
          .map((task) => task.trim())
          .filter(Boolean),
      }))
      .filter((subject) => subject.tasks.length > 0);
    if (validData.length === 0) {
      addToast("Keep at least one valid subject with tasks.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/api/syllabus/bulk-save", {
        subjects: validData,
      });
      if (res.data.success) {
        const { createdSubjectsCount, reusedSubjectsCount, createdTasksCount } =
          res.data;
        addToast(
          `Imported ${createdTasksCount} tasks! (${createdSubjectsCount} new subjects, ${reusedSubjectsCount} existing linked)`,
          "success",
        );
        onSuccess();
        handleClose();
      }
    } catch (err) {
      addToast(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to save imported syllabus.",
        "error",
      );
      setSaving(false);
    }
  };

  const totalTasks = parsedData.reduce(
    (acc, curr) => acc + (curr.tasks?.length || 0),
    0,
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={
        <span className="inline-flex items-center gap-2">
          <Brain size={20} />
          Import Syllabus via AI
        </span>
      }
    >
      {/* STEP 1: INPUT TAB FORM */}
      {step === "input" && (
        <form onSubmit={handleParse} className="space-y-4">
          {/* Tab Switcher */}
          <div className="flex border-b border-sand">
            <button
              type="button"
              onClick={() => setActiveTab("text")}
              className={`pb-2 px-4 text-sm font-semibold border-b-2 transition-all ${
                activeTab === "text"
                  ? "border-primary text-primary"
                  : "border-transparent text-warmgray hover:text-espresso"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <Pencil size={15} />
                Paste Text
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("pdf")}
              className={`pb-2 px-4 text-sm font-semibold border-b-2 transition-all ${
                activeTab === "pdf"
                  ? "border-primary text-primary"
                  : "border-transparent text-warmgray hover:text-espresso"
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <FileText size={15} />
                Upload PDF
              </span>
            </button>
          </div>

          {activeTab === "text" ? (
            <div>
              <label className="block text-xs font-semibold text-warmgray uppercase tracking-wider mb-1">
                Paste Course Syllabus or Chapter Outline
              </label>
              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste course syllabus here... e.g.
Physics 101:
Chapter 1: Kinematics and Vectors
Chapter 2: Newton's Laws and Energy
Chapter 3: Waves and Oscillations"
                className="w-full bg-cream border border-sand rounded-xl p-3 text-sm text-espresso focus:outline-none focus:border-primary placeholder:text-warmgray/50"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-warmgray uppercase tracking-wider mb-1">
                Upload Syllabus PDF File (Max 5MB)
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setPdfFile(e.target.files[0] || null)}
                className="w-full bg-cream border border-sand rounded-xl p-2 text-sm text-espresso file:mr-4 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
              />
              {pdfFile && (
                <p className="text-xs text-primary font-medium mt-1">
                  Selected: {pdfFile.name}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <span className="inline-flex items-center gap-1">
                <Brain size={16} />
                Extract Subjects & Tasks
              </span>
            </Button>
          </div>
        </form>
      )}

      {/* STEP 2: LOADING STATE */}
      {step === "loading" && (
        <div className="py-8 text-center space-y-3">
          <Brain size={40} className="mx-auto animate-bounce text-primary" />
          <h3 className="text-lg font-bold text-espresso">
            AI is parsing your syllabus...
          </h3>
          <p className="text-sm text-warmgray">
            Extracting subjects, creating Pomodoro tasks, and generating
            revision plans.
          </p>
        </div>
      )}

      {/* STEP 3: PREVIEW & EDIT STATE */}
      {step === "preview" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-primary/10 p-3 rounded-xl border border-primary/20">
            <div>
              <p className="text-sm font-bold text-espresso">
                Found {parsedData.length} Subjects & {totalTasks} Tasks
              </p>
              <p className="text-xs text-warmgray">
                Includes study units and revision topics.
              </p>
            </div>
            <span className="text-xs font-bold text-game-xp bg-amber-100 px-2 py-1 rounded-full">
              +{totalTasks * 100} XP Potential
            </span>
          </div>

          <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
            {parsedData.map((subj, sIdx) => (
              <div
                key={sIdx}
                className="bg-cream p-3 rounded-xl border border-sand space-y-2"
              >
                <div className="flex items-center justify-between gap-2 border-b border-sand pb-2">
                  <div className="flex items-center gap-2 flex-1">
                    <IconSymbol symbol={subj.icon} size={22} />
                    <input
                      type="text"
                      value={subj.name}
                      onChange={(e) =>
                        handleSubjectNameChange(sIdx, e.target.value)
                      }
                      className="font-bold text-espresso bg-transparent text-sm flex-1 focus:outline-none focus:border-b focus:border-primary"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveSubject(sIdx)}
                    className="text-warmgray hover:text-status-missed text-xs"
                    title="Remove Subject"
                  >
                    <span className="inline-flex items-center gap-1">
                      <Trash2 size={14} />
                      Remove Subject
                    </span>
                  </button>
                </div>

                <div className="space-y-1 pl-2">
                  {subj.tasks.map((taskStr, tIdx) => (
                    <div key={tIdx} className="flex items-center gap-2">
                      <span className="text-xs text-warmgray">•</span>
                      <input
                        type="text"
                        value={taskStr}
                        onChange={(e) =>
                          handleTaskChange(sIdx, tIdx, e.target.value)
                        }
                        className="text-xs text-espresso bg-transparent flex-1 focus:outline-none focus:border-b focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveTask(sIdx, tIdx)}
                        className="text-warmgray hover:text-status-missed text-xs px-1"
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleAddTask(sIdx)}
                  className="text-xs text-primary font-semibold hover:underline pt-1"
                >
                  <span className="inline-flex items-center gap-1">
                    <Plus size={14} />
                    Add task to {subj.name}
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-sand">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep("input")}
            >
              ← Start Over
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSaveAll}
              disabled={saving}
            >
              {saving ? (
                "Importing..."
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Save size={16} />
                  Confirm & Import All
                </span>
              )}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default ImportSyllabusModal;
