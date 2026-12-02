import { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  Heart,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import api from "../../utils/api.js";
import useGroupChatStore from "../../stores/groupChatStore.js";
import useGroupStore from "../../stores/groupStore.js";
import useToastStore from "../../stores/toastStore.js";
import InitialAvatar from "../ui/InitialAvatar.jsx";

const MAX_FILE_SIZE = 15 * 1024 * 1024;

function sameId(left, right) {
  return Boolean(left && right && String(left) === String(right));
}

function formatTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatFileSize(bytes) {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size <= 0) return "";
  if (size < 1024) return `${Math.round(size)} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function resolveFileUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  const base = api.defaults.baseURL || "";
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

function MessageText({ content, isMine }) {
  const parts = String(content || "").split(/(https?:\/\/[^\s]+)/g);

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
      {parts.map((part, index) => {
        if (/^https?:\/\/\S+$/.test(part)) {
          return (
            <a
              key={index}
              href={part}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1 break-all font-semibold underline active:scale-95 ${
                isMine
                  ? "text-[#FDE68A] hover:text-white"
                  : "text-[#D97706] hover:text-[#B45309]"
              }`}
            >
              {part}
              <ExternalLink size={12} className="shrink-0" aria-hidden="true" />
            </a>
          );
        }
        return part;
      })}
    </p>
  );
}

function InstagramGroupChat({
  groupId,
  groupName,
  currentUser,
  heightClassName = "h-[calc(100vh-210px)] min-h-[580px]",
}) {
  const {
    messages,
    isLoadingHistory,
    error,
    initializeGroupChat,
    disconnectGroupChat,
    sendMessage,
    toggleReaction,
    clearError,
  } = useGroupChatStore();
  const subscribeGroup = useGroupStore((state) => state.subscribeToGroupChat);
  const unsubscribeGroup = useGroupStore(
    (state) => state.unsubscribeFromGroupChat,
  );
  const addToast = useToastStore((state) => state.addToast);

  const [text, setText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!groupId) return undefined;

    initializeGroupChat(groupId);
    subscribeGroup(groupId);

    return () => {
      unsubscribeGroup(groupId);
      disconnectGroupChat(groupId);
    };
  }, [
    groupId,
    initializeGroupChat,
    disconnectGroupChat,
    subscribeGroup,
    unsubscribeGroup,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(
    () => () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    },
    [filePreview],
  );

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      addToast("Attachment must be 15MB or smaller", "error");
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setFilePreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : null);
  };

  const handleClearFile = () => {
    if (filePreview) URL.revokeObjectURL(filePreview);
    setSelectedFile(null);
    setFilePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSend = async (event) => {
    event.preventDefault();
    if ((!text.trim() && !selectedFile) || isSending) return;

    setIsSending(true);
    try {
      await sendMessage(text, selectedFile);
      setText("");
      handleClearFile();
    } catch (sendError) {
      addToast(sendError.message || "Unable to send message", "error");
    } finally {
      setIsSending(false);
    }
  };

  const handleReact = async (messageId) => {
    if (!currentUser?._id) return;
    try {
      await toggleReaction(messageId, currentUser._id);
    } catch (reactionError) {
      addToast(reactionError.message || "Unable to update reaction", "error");
    }
  };

  const messageCount = messages.filter((message) => message.kind !== "activity").length;

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border border-[#E7DCCF] bg-[#FFFCF7] font-['Outfit'] text-[#3B2F2F] shadow-xs ${heightClassName}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#E7DCCF] bg-[#FFF8F0]/70 px-5 py-3.5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold leading-tight text-[#3B2F2F]">
            <span className="truncate">{groupName || "Group chat"}</span>
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-[#65A30D]"
              title="Real-time connected"
            />
          </h2>
          <p className="mt-0.5 text-xs text-[#7C6A5D]">
            Messages save automatically for your group.
          </p>
        </div>
        <span className="rounded-lg border border-[#E7DCCF] bg-[#FFF8F0] px-2.5 py-1 font-['JetBrains_Mono'] text-xs font-semibold tabular-nums text-[#7C6A5D]">
          {messageCount} messages
        </span>
      </div>

      {error ? (
        <div className="flex items-center justify-between gap-3 border-b border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-2 text-xs font-semibold text-[#B91C1C]">
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
            className="rounded-full p-1 text-[#B91C1C] transition hover:bg-[#EF4444]/15 active:scale-95"
            aria-label="Dismiss chat error"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="flex-1 space-y-1.5 overflow-y-auto bg-[#FFF8F0]/30 p-4">
        {isLoadingHistory ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-[#7C6A5D]">
            <Loader2 size={24} className="animate-spin text-[#D97706]" aria-hidden="true" />
            <span className="text-xs font-medium">Loading saved messages...</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <Users size={40} className="text-[#E7DCCF]" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-[#3B2F2F]">No messages yet</p>
            <p className="mt-1 max-w-xs text-xs text-[#7C6A5D]">
              Say hello or share a study link. Your group chat stays saved.
            </p>
          </div>
        ) : (
          messages.map((message, index) => {
            if (message.kind === "activity") {
              const duration = Math.max(0, Number(message.duration) || 0);
              const xp = Math.max(0, Number(message.xp) || 0);

              return (
                <div
                  key={message._id || message.id}
                  className="flex justify-center py-1.5"
                >
                  <div className="inline-flex max-w-[92%] items-center gap-2 rounded-full border border-[#E7DCCF] bg-[#FEF3C7]/85 px-3 py-1.5 text-[11px] font-semibold text-[#7C6A5D] shadow-sm">
                    <Sparkles size={12} className="shrink-0 text-[#D97706]" aria-hidden="true" />
                    <span className="truncate">
                      <span className="font-bold text-[#3B2F2F]">
                        {message.username || "A member"}
                      </span>{" "}
                      completed a{" "}
                      <span className="font-['JetBrains_Mono'] tabular-nums">
                        {duration}m
                      </span>{" "}
                      focus session
                    </span>
                    <span className="shrink-0 font-['JetBrains_Mono'] font-bold tabular-nums text-[#65A30D]">
                      +{xp} XP
                    </span>
                  </div>
                </div>
              );
            }

            const sender = message.senderId || {};
            const senderId = sender._id || sender.id || sender;
            const isMine = sameId(senderId, currentUser?._id);
            const previous = messages[index - 1];
            const next = messages[index + 1];
            const previousSenderId =
              previous?.senderId?._id || previous?.senderId?.id || previous?.senderId;
            const nextSenderId =
              next?.senderId?._id || next?.senderId?.id || next?.senderId;
            const isFirstInBurst = !sameId(previousSenderId, senderId);
            const isLastInBurst = !sameId(nextSenderId, senderId);
            const hasReacted = message.reactions.some((reaction) =>
              sameId(reaction.user, currentUser?._id),
            );
            const senderName = sender.username || sender.name || "Member";

            return (
              <div
                key={message._id || message.id}
                className={`flex flex-col ${isMine ? "items-end" : "items-start"} ${
                  isFirstInBurst ? "mt-2.5" : "mt-0.5"
                }`}
              >
                {!isMine && isFirstInBurst ? (
                  <span className="mb-1 pl-9 text-[11px] font-bold text-[#D97706]">
                    {senderName}
                  </span>
                ) : null}

                <div
                  className={`flex max-w-[88%] items-end gap-2 sm:max-w-[74%] ${
                    isMine ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  {!isMine ? (
                    <div className="h-7 w-7 shrink-0">
                      {isLastInBurst ? (
                        <InitialAvatar
                          avatar={sender.avatar}
                          name={senderName}
                          size={28}
                        />
                      ) : null}
                    </div>
                  ) : null}

                  <div
                    onDoubleClick={() => handleReact(message._id)}
                    className={`relative select-text px-4 py-2.5 transition-all ${
                      isMine
                        ? "rounded-2xl rounded-br-lg bg-[#3B2F2F] text-[#FFF8F0]"
                        : "rounded-2xl rounded-bl-lg border border-[#E7DCCF] bg-[#FFFCF7] text-[#3B2F2F]"
                    }`}
                  >
                    {message.file?.fileType === "image" && message.file?.url ? (
                      <button
                        type="button"
                        onClick={() =>
                          window.open(resolveFileUrl(message.file.url), "_blank")
                        }
                        className="mb-2 block max-h-60 w-full overflow-hidden rounded-xl border border-black/10 active:scale-95"
                      >
                        <img
                          src={resolveFileUrl(message.file.url)}
                          alt={message.file.originalName || "Attached image"}
                          className="max-h-60 w-full object-cover"
                        />
                      </button>
                    ) : null}

                    {message.file && message.file.fileType !== "image" ? (
                      <a
                        href={resolveFileUrl(message.file.url)}
                        download={message.file.originalName || "attachment"}
                        target="_blank"
                        rel="noreferrer"
                        className={`mb-2 flex items-center gap-2.5 rounded-xl border p-2 transition active:scale-95 ${
                          isMine
                            ? "border-white/20 bg-white/10"
                            : "border-[#E7DCCF] bg-[#FFF8F0]"
                        }`}
                      >
                        <span
                          className={`rounded-lg p-2 ${
                            isMine ? "bg-white/20" : "bg-[#E7DCCF]/60"
                          }`}
                        >
                          <FileText size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 pr-1">
                          <span className="block truncate text-xs font-bold">
                            {message.file.originalName || "Attachment"}
                          </span>
                          <span className="block font-['JetBrains_Mono'] text-[10px] tabular-nums opacity-70">
                            {formatFileSize(message.file.fileSize) || "File"}
                            {message.file.fileType
                              ? ` · ${String(message.file.fileType).toUpperCase()}`
                              : ""}
                          </span>
                        </span>
                        <Download size={14} aria-hidden="true" />
                      </a>
                    ) : null}

                    {message.text ? (
                      <MessageText content={message.text} isMine={isMine} />
                    ) : null}

                    <div
                      className={`mt-1 text-right font-['JetBrains_Mono'] text-[10px] tabular-nums ${
                        isMine ? "text-white/60" : "text-[#7C6A5D]"
                      }`}
                    >
                      {formatTime(message.createdAt)}
                    </div>

                    {message.reactions.length > 0 ? (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleReact(message._id);
                        }}
                        className={`absolute -bottom-2 flex items-center gap-1 rounded-full border border-[#E7DCCF] bg-[#FFFCF7] px-1.5 py-0.5 shadow-sm transition active:scale-95 ${
                          isMine ? "left-2" : "right-2"
                        }`}
                        aria-label={
                          hasReacted ? "Remove heart reaction" : "Add heart reaction"
                        }
                      >
                        <Heart
                          size={12}
                          className="fill-[#EF4444] text-[#EF4444]"
                          aria-hidden="true"
                        />
                        {message.reactions.length > 1 ? (
                          <span className="font-['JetBrains_Mono'] text-[10px] font-bold tabular-nums text-[#3B2F2F]">
                            {message.reactions.length}
                          </span>
                        ) : null}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {selectedFile ? (
        <div className="flex items-center justify-between gap-3 border-t border-[#E7DCCF] bg-[#FFF8F0] px-4 py-2">
          <div className="flex min-w-0 items-center gap-2">
            {filePreview ? (
              <img
                src={filePreview}
                alt="Attachment preview"
                className="h-8 w-8 rounded-lg border border-[#E7DCCF] object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E7DCCF]/60">
                <FileText size={16} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#3B2F2F]">
                {selectedFile.name}
              </p>
              <p className="font-['JetBrains_Mono'] text-[10px] tabular-nums text-[#7C6A5D]">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClearFile}
            className="rounded-lg p-1 text-[#7C6A5D] transition hover:bg-[#E7DCCF]/50 hover:text-[#EF4444] active:scale-95"
            aria-label="Remove attachment"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSend} className="border-t border-[#E7DCCF] bg-[#FFFCF7] p-3">
        <div className="flex items-center gap-2 rounded-full border border-[#E7DCCF] bg-[#FFF8F0] px-3 py-1.5 transition focus-within:border-[#D97706]">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*,.pdf,.doc,.docx,.txt"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rounded-full p-1.5 text-[#7C6A5D] transition hover:text-[#D97706] active:scale-95"
            title="Attach image, PDF, or study document"
          >
            <Paperclip size={16} aria-hidden="true" />
          </button>
          <input
            type="text"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={2000}
            placeholder="Message your group (paste links, double-tap to heart)..."
            className="min-w-0 flex-1 bg-transparent text-sm text-[#3B2F2F] placeholder:text-[#7C6A5D]/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={(!text.trim() && !selectedFile) || isSending}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
              text.trim() || selectedFile
                ? "bg-[#D97706] text-white shadow-warm hover:bg-[#B45309]"
                : "cursor-not-allowed text-[#7C6A5D]/40"
            }`}
            aria-label="Send message"
          >
            {isSending ? (
              <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            ) : (
              <Send size={16} aria-hidden="true" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default InstagramGroupChat;
