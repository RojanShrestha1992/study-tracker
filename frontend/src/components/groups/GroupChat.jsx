import { useEffect, useRef, useState } from "react";
import { FileText, Link2, Paperclip, Send, X } from "lucide-react";
import InitialAvatar from "../ui/InitialAvatar.jsx";
import Button from "../ui/Button.jsx";
import useGroupStore from "../../stores/groupStore.js";

function getSenderId(message) {
  const sender = message?.senderId;
  return sender?._id || sender?.id || sender;
}

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function AttachmentCard({ attachment }) {
  const isNote = attachment.resourceType === "note";
  const Icon = attachment.resourceType === "link" ? Link2 : FileText;

  if (isNote) {
    return (
      <div className="mt-2 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-3">
        <p className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
          <FileText size={14} aria-hidden="true" />
          {attachment.title}
        </p>
        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-[#3B2F2F]/80">
          {attachment.url}
        </p>
      </div>
    );
  }

  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      className="mt-2 flex items-center gap-2 rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] p-3 transition hover:border-[#D97706] active:scale-95"
    >
      <Icon size={16} className="shrink-0 text-[#D97706]" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate text-xs font-bold text-[#3B2F2F]">
        {attachment.title}
      </span>
      <span className="text-[10px] font-bold uppercase text-[#7C6A5D]">
        {attachment.resourceType}
      </span>
    </a>
  );
}

function GroupChat({ groupId, messages, isLoading, currentUserId, onSend }) {
  const subscribeToGroupChat = useGroupStore((state) => state.subscribeToGroupChat);
  const unsubscribeFromGroupChat = useGroupStore(
    (state) => state.unsubscribeFromGroupChat,
  );
  const messagesEndRef = useRef(null);
  const [content, setContent] = useState("");
  const [showAttachments, setShowAttachments] = useState(false);
  const [resourceType, setResourceType] = useState("link");
  const [attachmentTitle, setAttachmentTitle] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!groupId) return undefined;

    subscribeToGroupChat(groupId);
    return () => unsubscribeFromGroupChat(groupId);
  }, [groupId, subscribeToGroupChat, unsubscribeFromGroupChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const addAttachment = () => {
    const title = attachmentTitle.trim();
    const url = attachmentUrl.trim();
    if (!title || !url) return;

    setPendingAttachments((current) => [
      ...current,
      { resourceType, title, url },
    ])
    setAttachmentTitle("");
    setAttachmentUrl("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const text = content.trim();
    if ((!text && pendingAttachments.length === 0) || sending) return;

    setSending(true);
    const sent = await onSend({
      content: text || "Shared a resource",
      attachments: pendingAttachments,
    })
    setSending(false)
    if (!sent) return

    setContent("");
    setPendingAttachments([]);
    setShowAttachments(false);
  };

  return (
    <section className="rounded-3xl border border-[#E7DCCF] bg-[#FFFCF7] p-6 shadow-warm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#3B2F2F]">Group chat</h2>
          <p className="mt-1 text-xs text-[#7C6A5D]">
            Share updates, questions, and useful resources.
          </p>
        </div>
        <span className="font-['JetBrains_Mono'] text-xs font-bold tabular-nums text-[#7C6A5D]">
          {messages.length} messages
        </span>
      </div>

      <div className="mt-5 max-h-[28rem] min-h-64 space-y-4 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-2xl bg-[#E7DCCF]/50"
              />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
              <Send size={20} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-[#3B2F2F]">
              Start the conversation
            </p>
            <p className="mt-1 text-xs text-[#7C6A5D]">
              Say hello or attach a resource for your group.
            </p>
          </div>
        ) : (
          messages.map((message) => {
            const senderId = getSenderId(message)
            const isOwn = String(senderId) === String(currentUserId || "")
            const sender = message.senderId || {}
            return (
              <div
                key={message._id || message.id}
                className={`flex max-w-[88%] gap-2 ${isOwn ? "ml-auto flex-row-reverse" : ""}`}
              >
                <InitialAvatar
                  avatar={sender.avatar}
                  name={sender.name}
                  size={30}
                  className="mt-auto"
                />
                <div
                  className={`min-w-0 rounded-2xl px-4 py-3 shadow-warm ${
                    isOwn
                      ? "bg-[#3B2F2F] text-white"
                      : "border border-[#E7DCCF] bg-[#FFF8F0] text-[#3B2F2F]"
                  }`}
                >
                  {!isOwn ? (
                    <p className="mb-1 text-xs font-bold text-[#B45309]">
                      {sender.name || "Member"}
                    </p>
                  ) : null}
                  <p className="whitespace-pre-wrap break-words text-sm leading-6">
                    {message.content}
                  </p>
                  {(message.attachments || []).map((attachment, index) => (
                    <AttachmentCard
                      key={`${message._id}-${index}`}
                      attachment={attachment}
                    />
                  ))}
                  <p
                    className={`mt-2 font-['JetBrains_Mono'] text-[10px] tabular-nums ${isOwn ? "text-white/60" : "text-[#7C6A5D]"}`}
                  >
                    {formatTime(message.createdAt)}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="mt-5 border-t border-[#E7DCCF] pt-4">
        {pendingAttachments.length ? (
          <div className="mb-3 flex flex-wrap gap-2">
            {pendingAttachments.map((attachment, index) => (
              <span
                key={`${attachment.title}-${index}`}
                className="flex items-center gap-2 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#B45309]"
              >
                {attachment.title}
                <button
                  type="button"
                  onClick={() =>
                    setPendingAttachments((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                  className="rounded-full p-0.5 transition hover:bg-[#FACC15]/60 active:scale-95"
                  aria-label={`Remove ${attachment.title}`}
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        {showAttachments ? (
          <div className="mb-3 space-y-3 rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] p-3">
            <div className="grid gap-3 sm:grid-cols-[7rem_1fr]">
              <select
                value={resourceType}
                onChange={(event) => setResourceType(event.target.value)}
                className="rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] px-3 py-2 text-sm text-[#3B2F2F] outline-none focus:border-[#D97706]"
                aria-label="Attachment type"
              >
                <option value="link">Web link</option>
                <option value="pdf">PDF</option>
                <option value="note">Note</option>
              </select>
              <input
                value={attachmentTitle}
                onChange={(event) => setAttachmentTitle(event.target.value)}
                maxLength={120}
                placeholder="Resource title"
                className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] px-3 py-2 text-sm text-[#3B2F2F] outline-none focus:border-[#D97706]"
              />
            </div>
            <input
              value={attachmentUrl}
              onChange={(event) => setAttachmentUrl(event.target.value)}
              maxLength={1000}
              placeholder={
                resourceType === "note" ? "Write a short note" : "https://..."
              }
              className="w-full rounded-xl border border-[#E7DCCF] bg-[#FFFCF7] px-3 py-2 text-sm text-[#3B2F2F] outline-none focus:border-[#D97706]"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={addAttachment}
                disabled={!attachmentTitle.trim() || !attachmentUrl.trim()}
                className="rounded-xl bg-[#FEF3C7] px-3 py-2 text-xs font-bold text-[#B45309] transition hover:bg-[#FACC15]/50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add attachment
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setShowAttachments((current) => !current)}
            className={`rounded-xl border border-[#E7DCCF] p-2.5 transition active:scale-95 ${
              showAttachments
                ? "bg-[#FEF3C7] text-[#B45309]"
                : "bg-[#FFF8F0] text-[#7C6A5D] hover:text-[#D97706]"
            }`}
            aria-label="Attach resource"
          >
            <Paperclip size={18} aria-hidden="true" />
          </button>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Message your study group..."
            className="min-h-12 flex-1 resize-none rounded-2xl border border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2.5 text-sm text-[#3B2F2F] outline-none transition focus:border-[#D97706] focus:ring-2 focus:ring-[#FACC15]/40"
          />
          <Button
            type="submit"
            size="sm"
            disabled={sending || (!content.trim() && pendingAttachments.length === 0)}
            className="h-12 px-4"
          >
            <Send size={16} aria-hidden="true" />
          </Button>
        </div>
      </form>
    </section>
  );
}

export default GroupChat;
