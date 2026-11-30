import { useEffect, useState } from "react";
import Button from "../components/ui/Button.jsx";
import SubjectCard from "../components/subjects/SubjectCard.jsx";
import SubjectModal from "../components/subjects/SubjectModal.jsx";
import api from "../utils/api.js";
import useToastStore from "../stores/toastStore.js";
import ConfirmDialog from "../components/ui/ConfirmDialog.jsx";
import { SkeletonGroup } from "../components/ui/SkeletonLoader.jsx";
import ImportSyllabusModal from "../components/subjects/ImportSyllabusModal.jsx";
import IconSymbol from "../components/ui/IconSymbol.jsx";

function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [subjectToDelete, setSubjectToDelete] = useState(null);
  const addToast = useToastStore((state) => state.addToast);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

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

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/subjects/${id}`);
      addToast("Subject deleted", "info");
      setSubjectToDelete(null);
      fetchSubjects();
    } catch (error) {
      addToast(
        error.response?.data?.message || "Unable to delete subject",
        "error",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl border border-sand bg-surface p-6 shadow-warm md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold text-espresso">
            <IconSymbol symbol="📚" size={30} />
            My Subjects
          </h1>
          <p className="mt-1 text-warmgray">
            Organize your learning by topic and stay focused.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setIsImportModalOpen(true)}
          >
            {/* <span className="inline-flex items-center gap-1">
              <IconSymbol symbol="🧠" size={17} />
              Import Syllabus
            </span> */}
          </Button>

          <Button
            onClick={() => {
              setEditingSubject(null);
              setIsModalOpen(true);
            }}
          >
            + Add Subject
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonGroup
            count={6}
            variant="card"
            className="h-44 rounded-3xl"
          />
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl border border-sand bg-surface p-10 text-center shadow-warm">
          <IconSymbol
            symbol="📚"
            size={60}
            className="mx-auto mb-4 text-primary"
          />
          <h2 className="text-xl font-semibold text-espresso">
            No subjects yet.
          </h2>
          <p className="mt-2 text-warmgray">
            Add your first one to start tracking your study plan.
          </p>
          <div className="mt-6 flex justify-center">
            <Button
              onClick={() => {
                setEditingSubject(null);
                setIsModalOpen(true);
              }}
            >
              Add Subject
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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

      <ImportSyllabusModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={fetchSubjects} // Refetches subject list upon successful bulk save
      />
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
        message="Are you sure? This will also delete all related sessions and tasks."
        confirmText="Delete"
        confirmVariant="danger"
        onConfirm={() => handleDelete(subjectToDelete)}
      />
    </div>
  );
}

export default Subjects;
