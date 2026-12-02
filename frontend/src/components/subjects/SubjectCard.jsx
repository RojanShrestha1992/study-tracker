import { useNavigate } from "react-router-dom";
import { BookOpen, Layers } from "lucide-react";
import Button from "../ui/Button.jsx";
import IconSymbol from "../ui/IconSymbol.jsx";

function SubjectCard({ subject, onEdit, onDelete }) {
  const navigate = useNavigate();

  return (
    <div
      className="rounded-3xl border border-sand bg-surface p-6 shadow-warm"
      style={{ borderLeft: `4px solid ${subject.color}` }}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <IconSymbol symbol={subject.icon} size={40} />
        <div className="text-right text-sm text-warmgray">
          <p>{subject.totalTimeStudied || 0} min</p>
        </div>
      </div>
      <h3 className="text-xl font-semibold text-espresso">{subject.name}</h3>
      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            navigate(`/subjects/${subject._id}/syllabus`, {
              state: { subjectName: subject.name },
            })
          }
          className="flex-1 justify-center"
        >
          <Layers size={15} aria-hidden="true" />
          Syllabus
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            navigate(`/subjects/${subject._id}/chapters`, {
              state: { subjectName: subject.name },
            })
          }
          className="flex-1 justify-center"
        >
          <BookOpen size={15} aria-hidden="true" />
          Chapters
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onEdit(subject)}
          className="flex-1 justify-center"
        >
          Edit
        </Button>
        <Button
          variant="danger"
          size="sm"
          onClick={() => onDelete(subject._id)}
          className="flex-1 justify-center "
        >
          Delete
        </Button>
      </div>
    </div>
  );
}

export default SubjectCard;
