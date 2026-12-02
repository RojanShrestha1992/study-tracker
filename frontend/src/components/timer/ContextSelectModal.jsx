import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown } from 'lucide-react';
import Modal from '../ui/Modal.jsx';
import api from '../../utils/api.js';
import useToastStore from '../../stores/toastStore.js';

function getErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback;
}

function SelectDropdown({ value, options, onChange, disabled, placeholder, ariaLabel }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectedOption = options.find((option) => option.value === value) || null;

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-2.5 text-left text-sm font-semibold text-[#3B2F2F] outline-none transition-colors hover:border-[#D97706]/40 focus:border-[#D97706] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span
          className={`min-w-0 flex-1 truncate ${
            selectedOption ? 'text-[#3B2F2F]' : 'text-[#3B2F2F]/50'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#3B2F2F]/40 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] p-1 shadow-warm"
        >
          {options.map((option) => {
            const isSelected = option.value === value;

            return (
              <li key={option.value}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(option.value);
                    setIsOpen(false);
                  }}
                  className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors active:scale-[0.99] ${
                    isSelected
                      ? 'bg-[#FEF3C7] font-semibold text-[#3B2F2F]'
                      : 'text-[#3B2F2F]/80 hover:bg-[#FFF8F0]'
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected ? (
                    <Check size={14} className="shrink-0 text-[#D97706]" aria-hidden="true" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function ContextSelectModal({ subjects, isLoadingSubjects, initialContext, onConfirm, onClose }) {
  const addToast = useToastStore((state) => state.addToast);

  const [draftSubject, setDraftSubject] = useState(initialContext?.subject || null);
  const [draftChapter, setDraftChapter] = useState(initialContext?.chapter || null);
  const [draftTask, setDraftTask] = useState(initialContext?.task || null);
  const [chapters, setChapters] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loadedSubjectId, setLoadedSubjectId] = useState(null);

  const draftSubjectId = draftSubject?._id || null;
  const isLoadingContext = Boolean(draftSubjectId) && loadedSubjectId !== draftSubjectId;

  useEffect(() => {
    if (!draftSubjectId) return undefined;

    let cancelled = false;

    const loadContext = async () => {
      try {
        const [chapterResponse, taskResponse] = await Promise.all([
          api.get(`/api/chapters/subject/${draftSubjectId}`),
          api.get(`/api/tasks?subjectId=${encodeURIComponent(draftSubjectId)}`),
        ]);

        if (!cancelled) {
          setChapters(chapterResponse.data.chapters || []);
          setTasks(taskResponse.data.tasks || []);
          setLoadedSubjectId(draftSubjectId);
        }
      } catch (error) {
        if (!cancelled) {
          addToast(getErrorMessage(error, 'Unable to load chapter context'), 'error');
          setChapters([]);
          setTasks([]);
          setLoadedSubjectId(draftSubjectId);
        }
      }
    };

    void loadContext();
    return () => {
      cancelled = true;
    };
  }, [addToast, draftSubjectId]);

  const subjectOptions = [
    {
      value: '',
      label: isLoadingSubjects ? 'Loading subjects...' : 'Select Subject (optional)',
    },
    ...subjects.map((subject) => ({ value: subject._id, label: subject.name })),
  ];

  const chapterOptions = [
    {
      value: '',
      label: isLoadingContext ? 'Loading chapters...' : 'No chapter',
    },
    ...chapters.map((chapter) => ({
      value: chapter._id,
      label: `Ch. ${chapter.chapterNumber} · ${chapter.title}`,
    })),
  ];

  const taskOptions = [
    {
      value: '',
      label: isLoadingContext
        ? 'Loading tasks...'
        : tasks.length === 0
          ? 'No tasks for this subject'
          : 'No task',
    },
    ...tasks.map((task) => ({ value: task._id, label: task.title })),
  ];

  const handleSubjectChange = (subjectId) => {
    const nextSubject = subjects.find((subject) => subject._id === subjectId) || null;
    if (nextSubject?._id === draftSubjectId) return;

    setDraftSubject(nextSubject);
    setDraftChapter(null);
    setDraftTask(null);
  };

  const handleChapterChange = (chapterId) => {
    setDraftChapter(chapters.find((chapter) => chapter._id === chapterId) || null);
  };

  const handleTaskChange = (taskId) => {
    setDraftTask(tasks.find((task) => task._id === taskId) || null);
  };

  const handleConfirm = () => {
    onConfirm({ subject: draftSubject, chapter: draftChapter, task: draftTask });
    onClose();
  };

  const handleClear = () => {
    onConfirm({ subject: null, chapter: null, task: null });
    onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title="Select Focus Target">
      <div className="min-w-0 space-y-4">
        <div className="min-w-0">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#3B2F2F]/40">
            Subject
          </span>
          <SelectDropdown
            value={draftSubjectId || ''}
            options={subjectOptions}
            onChange={handleSubjectChange}
            disabled={isLoadingSubjects}
            placeholder="Select Subject (optional)"
            ariaLabel="Subject"
          />
        </div>

        {!isLoadingSubjects && subjects.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E7DCCF] bg-[#FFF8F0] p-4 text-sm text-[#3B2F2F]/60">
            No subjects yet.{' '}
            <Link
              to="/subjects"
              className="font-semibold text-[#B45309] hover:text-[#3B2F2F]"
            >
              Add a subject
            </Link>{' '}
            to focus on it.
          </p>
        ) : null}

        <div className="min-w-0">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#3B2F2F]/40">
            Chapter
          </span>
          <SelectDropdown
            value={draftChapter?._id || ''}
            options={chapterOptions}
            onChange={handleChapterChange}
            disabled={!draftSubjectId || isLoadingContext}
            placeholder="No chapter"
            ariaLabel="Chapter"
          />
        </div>

        <div className="min-w-0">
          <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#3B2F2F]/40">
            Task (Optional)
          </span>
          <SelectDropdown
            value={draftTask?._id || ''}
            options={taskOptions}
            onChange={handleTaskChange}
            disabled={!draftSubjectId || isLoadingContext}
            placeholder="No task"
            ariaLabel="Task"
          />
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        {initialContext?.subject ? (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-xl px-3 py-3 text-xs font-semibold text-[#3B2F2F]/50 transition-colors hover:text-[#EF4444] active:scale-95"
          >
            Clear
          </button>
        ) : null}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!draftSubject}
          className="flex-1 rounded-xl bg-[#D97706] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#B45309] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Confirm Target
        </button>
      </div>
    </Modal>
  );
}

export default ContextSelectModal;
