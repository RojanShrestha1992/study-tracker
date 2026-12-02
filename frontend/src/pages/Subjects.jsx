import { useEffect, useState } from "react";
import { BookOpen, Plus } from "lucide-react";
import SubjectCard from "../components/subjects/SubjectCard.jsx";
import SubjectModal from "../components/subjects/SubjectModal.jsx";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { SkeletonGroup } from "../components/ui/SkeletonLoader.jsx";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";

function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [subjectToDelete, setSubjectToDelete] = useState(null);
  const addToast = useToastStore((state) => state.addToast);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/api/subjects");
      setSubjects(data.subjects || []);
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to load subjects",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSubjects();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async () => {
    if (!subjectToDelete) return;

    try {
      await api.delete(`/api/subjects/${subjectToDelete._id}`);
      setSubjects((current) =>
        current.filter((subject) => subject._id !== subjectToDelete._id),
      );
      setSubjectToDelete(null);
      addToast("Subject deleted", "info");
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to delete subject",
        "error",
      );
    }
  };

  const openAddModal = () => {
    setEditingSubject(null);
    setIsModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 font-['Outfit'] text-[#3B2F2F]">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7DCCF] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D97706]">
            <BookOpen className="h-4 w-4" />
            <span>Curriculum</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#3B2F2F] sm:text-3xl">
            My Subjects
          </h1>
          <p className="mt-0.5 text-xs text-[#3B2F2F]/60">
            Select a subject to view and manage its chapters.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="flex items-center gap-2 self-start rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#B45309] active:scale-95 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Add Subject</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonGroup
            count={6}
            variant="card"
            className="h-48 rounded-2xl"
          />
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E7DCCF] bg-[#FFFCF7] p-10 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-[#D97706]" />
          <h2 className="mt-4 text-lg font-bold text-[#3B2F2F]">
            No subjects yet
          </h2>
          <p className="mt-1 text-sm text-[#3B2F2F]/60">
            Add your first subject to start building a chapter curriculum.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white transition-all hover:bg-[#B45309] active:scale-95"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject._id}
              subject={subject}
              onEdit={(item) => {
                setEditingSubject(item);
                setIsModalOpen(true);
              }}
              onDelete={setSubjectToDelete}
            />
          ))}
        </div>
      )}

      <SubjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        subject={editingSubject}
        onSuccess={fetchSubjects}
      />

      <ConfirmDialog
        isOpen={Boolean(subjectToDelete)}
        onClose={() => setSubjectToDelete(null)}
        title="Delete Subject"
        message={`Delete ${subjectToDelete?.name || "this subject"}? This will also remove its chapters, sessions, and tasks.`}
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default Subjects;
