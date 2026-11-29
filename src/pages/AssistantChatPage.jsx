import AttachmentDownloadButton from "../features/attachments/AttachmentDownloadButton";
import { getSourceUrl } from "../features/chat/answerSources";
import AttachmentCard from "../features/attachments/AttachmentCard";
import { useRef, useState } from "react";
import { useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bot, CheckCircle, Copy, FileText, LayoutDashboard, LogOut, MessageSquare,
  Menu, Paperclip, Plus, Search, Send, Wrench, X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import useLogout from "../features/auth/useLogout";
import { ErrorState } from "../components/common/AsyncState";
import NotificationBell from "../components/notifications/NotificationBell";
import { useResponsiveDrawer } from "../components/layout/useResponsiveDrawer";
import { CHAT_ATTACHMENT_ACCEPT } from "../features/chat/chatValidation";
import { useAssistantChat } from "../features/chat/useAssistantChat";
import { getFeedbackBySession } from "../features/feedback/feedbackService";
import { getHistoryDestination } from "../features/feedback/feedbackValidation";
import "./assistant-chatpage.css";

const suggestions = [
  { title: "Machine not starting", description: "Get possible causes and checks" },
  { title: "Pressure is low", description: "Troubleshoot hydraulic pressure" },
  { title: "Motor overheating", description: "Find electrical/mechanical causes" },
];

const sourceTitles = {
  internal_knowledge: "MaintAI Internal Knowledge",
  machine_document: "MaintAI Internal Knowledge",
  machine_manual: "MaintAI Internal Knowledge",
  manual: "MaintAI Internal Knowledge",
  approved_knowledge_base: "Approved Knowledge Base",
  approved_feedback: "Approved Knowledge Base",
  knowledge_base: "Approved Knowledge Base",
  uploaded_document: "Uploaded document",
  mixed: "Internal knowledge and uploaded documents",
  web: "External web sources",
  unverified: "No verified answer",
  general_ai: "General AI Knowledge",
};

const alternativePrompt = "Please suggest another evidence-based solution for the same machine and issue, different from your previous web answer. Use reliable sources. If no other verified solution is available, explain that.";

export default function AssistantChatPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const fileInputRef = useRef(null);
  const [historyLookup, setHistoryLookup] = useState({ session: null, error: null });
  const user = useSelector((state) => state.auth.user);
  const isManager = user?.role?.toLowerCase() === "manager";
  const userDisplayName = user?.name || user?.email || "User";
  const {
    isCompact,
    isOpen,
    openDrawer,
    closeDrawer,
    triggerRef,
    drawerRef,
  } = useResponsiveDrawer(location.pathname);
  const {
    state, setDraft, selectMachine, addAttachments, removeAttachment,
    sendMessage, openSession, submitResolution, continueTroubleshooting,
    startNewChat, resetChat,
  } = useAssistantChat();

  const { handleLogout, isLoggingOut, logoutError } = useLogout(() => {
    closeDrawer(false);
    resetChat();
  });

  const handleNewChat = () => {
    startNewChat();
    closeDrawer(false);
  };

  const openManagerDashboard = () => {
    closeDrawer(false);
    navigate("/manager");
  };

  const handleHistoryClick = async (session, isRetry = false) => {
    if ((!isRetry && historyLookup.session) || state.isSending) return;
    setHistoryLookup({ session, error: null });
    try {
      const feedback = await getFeedbackBySession(session.sessionId);
      const destination = getHistoryDestination({ feedback, sessionId: session.sessionId });
      if (destination) {
        closeDrawer(false);
        navigate(destination, { state: { feedback } });
      } else {
        await openSession(session);
        closeDrawer(false);
        setHistoryLookup({ session: null, error: null });
      }
    } catch (error) {
      setHistoryLookup({
        session,
        error: error.response?.data?.error || error.response?.data?.message || "Failed to check feedback for this chat.",
      });
    }
  };

  return (
    <div className="chat-page">
      <aside
        ref={drawerRef}
        id="assistant-sidebar"
        className={`chat-sidebar ${isOpen ? "chat-sidebar--open" : ""}`}
        aria-label="Chat navigation"
        aria-hidden={isCompact ? !isOpen : undefined}
        inert={isCompact && !isOpen ? true : undefined}
      >
        <button
          type="button"
          className="drawer-close-button chat-drawer-close"
          data-drawer-close
          aria-label="Close chat navigation"
          onClick={() => closeDrawer(true)}
        >
          <X size={22} />
        </button>

        <div className="chat-user-profile">
          <div className="chat-user-avatar" aria-hidden="true">
            <Bot size={26} />
          </div>
          <div className="chat-user-details">
            <strong title={userDisplayName}>{userDisplayName}</strong>
            <span>{user?.role || "User"}</span>
          </div>
        </div>

        <button className="new-chat-btn" onClick={handleNewChat} disabled={state.isSending || state.feedbackLoading}><Plus size={20} />New Chat</button>
        <div className="recent-section">
          <p className="section-label">Recent Chats</p>
          {historyLookup.error && <div className="history-lookup-error"><ErrorState>{historyLookup.error}</ErrorState><button onClick={() => handleHistoryClick(historyLookup.session, true)}>Retry</button></div>}
          {state.sessionsLoading ? <p className="sidebar-small-text">Loading chats...</p>
            : state.sessions.length === 0 ? <p className="sidebar-small-text">No recent chats yet</p>
              : state.sessions.map((session) => (
                <button className={`recent-chat-item ${state.sessionId === session.sessionId ? "active" : ""}`} key={session.sessionId} onClick={() => handleHistoryClick(session)} disabled={state.isSending || Boolean(historyLookup.session)}>
                  <MessageSquare size={18} /><span>{historyLookup.session?.sessionId === session.sessionId && !historyLookup.error ? "Checking..." : session.title || "Untitled Chat"}</span>
                </button>
              ))}
        </div>

        <div className="sidebar-footer">
          <button type="button" className="sidebar-footer-btn" onClick={() => navigate("/documents")}><FileText size={19} />Document submissions</button>
          {isManager && <button className="sidebar-footer-btn manager-dashboard-link" onClick={openManagerDashboard}><LayoutDashboard size={19} />Manager Dashboard</button>}
          {logoutError && <p role="alert">{logoutError}</p>}
          <button className="sidebar-footer-btn logout" onClick={handleLogout} disabled={isLoggingOut}><LogOut size={19} />{isLoggingOut ? "Logging out…" : "Logout"}</button>
        </div>
      </aside>

      {isCompact && isOpen && (
        <button
          type="button"
          className="drawer-overlay"
          aria-label="Close chat navigation"
          onClick={() => closeDrawer(true)}
          tabIndex={-1}
        />
      )}

      <main
        className="chat-main"
        aria-hidden={isCompact && isOpen ? true : undefined}
        inert={isCompact && isOpen ? true : undefined}
      >
        <header className="chat-topbar">
          <div className="chat-topbar-title">
            <button
              ref={triggerRef}
              type="button"
              className="navigation-menu-button"
              aria-label="Open chat navigation"
              aria-controls="assistant-sidebar"
              aria-expanded={isOpen}
              onClick={openDrawer}
            >
              <Menu size={23} />
            </button>
            <div><h1>Chat Assistant</h1><p>Ask machine issues and get troubleshooting support</p></div>
          </div>
          <div className="chat-topbar-actions">
            <NotificationBell />
            <div className="machine-select-control"><Wrench size={19} />
              <select value={state.selectedMachineId} onChange={(event) => selectMachine(event.target.value)} disabled={state.machinesLoading || Boolean(state.sessionId)}>
                <option value="">{state.machinesLoading ? "Loading machines..." : "Select Machine"}</option>
                {state.machines.map((machine) => <option key={machine._id} value={machine._id}>{machine.machineName || machine.name || "Unnamed Machine"}</option>)}
              </select>
            </div>
          </div>
        </header>

        {state.error && <div className="chat-error-banner" role="alert">{state.error}</div>}

        {state.messages.length === 0 ? (
          <section className="chat-home-content">
            <div className="home-bot-circle"><Bot size={48} /></div>
            <h2>How can I help you today?</h2>
            <p className="home-description">Describe your machine issue, error, sound, pressure problem, or upload an image for assistance.</p>
            <div className="suggestion-grid">
              {suggestions.map((item) => <button className="suggestion-card" key={item.title} onClick={() => setDraft(item.title)}><h3>{item.title}</h3><p>{item.description}</p></button>)}
            </div>
          </section>
        ) : (
          <section className="messages-area">
            {state.historyLoading && <div className="history-loading">Loading chat history...</div>}
            {state.messages.map((item, index) => (
              <div className={`message-row ${item.role === "user" ? "user-row" : "assistant-row"}`} key={item.id}>
                {item.role === "assistant" && <div className="message-avatar"><Bot size={20} /></div>}
                <div className={`message-bubble ${item.role === "user" ? "user-bubble" : "assistant-bubble"} ${item.isPending ? "pending-bubble" : ""}`}>
                  {item.role === "assistant" ? <div className="markdown-content"><ReactMarkdown remarkPlugins={[remarkGfm]}>{item.content}</ReactMarkdown></div> : <p>{item.content}</p>}
                  {item.role === "assistant" && item.sourceType === "web" && index === state.messages.length - 1 && !state.isSending && (
                    <div className="message-copy">
                      <button type="button" onClick={() => setDraft(alternativePrompt)}>
                        <Search size={16} aria-hidden="true" /> Ask for another solution
                      </button>
                    </div>
                  )}
                  {item.role === "assistant" && (item.sourceType || item.sourceMessage || item.sources?.length > 0) && <SourceDetails message={item} />}
                  {!item.isPending && <CopyMessageButton text={item.content} role={item.role} />}
                  {item.attachments?.map((attachment, index) => (
                    <AttachmentCard key={attachment.id || index} attachment={attachment} />
                  ))}
                </div>
              </div>
            ))}
            {state.isSending && <div className="message-row assistant-row"><div className="message-avatar"><Bot size={20} /></div><div className="message-bubble assistant-bubble"><p className="typing-text">SmartAssist is thinking...</p></div></div>}
          </section>
        )}

        <div className="chat-input-wrapper">
          {state.showResolutionPrompt && !state.isSending && (
            <div className="resolution-prompt">
              <div><strong>Was this solution helpful?</strong><span>Confirm whether the issue is resolved or continue troubleshooting.</span></div>
              <button className="resolution-btn resolved" onClick={() => submitResolution(true)} disabled={state.feedbackLoading}><CheckCircle size={18} />Resolved</button>
              <button className="resolution-btn continue" onClick={continueTroubleshooting} disabled={state.feedbackLoading}><MessageSquare size={18} />Continue troubleshooting</button>
            </div>
          )}

          {state.feedbackSubmitted ? (
            <div className="issue-resolved-bar"><span><CheckCircle size={19} />Solution submitted for manager review.</span><button onClick={startNewChat}>Start New Chat</button></div>
          ) : (
            <>
              {state.attachments.length > 0 && (
                <div className="attachment-list">
                  {state.attachments.map((attachment) => <AttachmentChip key={attachment.id} attachment={attachment} onRemove={() => removeAttachment(attachment.id)} disabled={state.isSending} />)}
                </div>
              )}
              <div className="chat-input-box">
                <input ref={fileInputRef} className="chat-file-input" type="file" accept={CHAT_ATTACHMENT_ACCEPT} multiple onChange={(event) => { addAttachments(event.target.files); event.target.value = ""; }} disabled={state.isSending} />
                <button className="attach-btn" onClick={() => fileInputRef.current?.click()} disabled={state.isSending} aria-label="Attach image or PDF"><Paperclip size={22} /></button>
                <input type="text" placeholder="Describe your issue..." value={state.draft} disabled={state.isSending} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.repeat) { event.preventDefault(); sendMessage(); } }} />
                <button className="send-btn" onClick={sendMessage} disabled={state.isSending}><Send size={22} /></button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function CopyMessageButton({ text, role }) {
  const [feedback, setFeedback] = useState("");

  async function copyMessage() {
    setFeedback("");
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Message copied");
    } catch {
      setFeedback("Could not copy. Select the message and copy it manually.");
    }
  }

  return (
    <div className="message-copy">
      <button type="button" onClick={copyMessage} disabled={!text}
        aria-label={role === "assistant" ? "Copy assistant response" : "Copy your message"}>
        <Copy size={16} aria-hidden="true" /> Copy
      </button>
      <span role="status">{feedback}</span>
    </div>
  );
}

function AttachmentChip({ attachment, onRemove, disabled }) {
  const isImage = attachment.file.type.startsWith("image/") || /\.(jpe?g|png)$/i.test(attachment.file.name);
  return (
    <div className="attachment-chip">
      {isImage ? <img src={attachment.previewUrl} alt="" /> : <FileText size={22} />}
      <a href={attachment.previewUrl} target="_blank" rel="noreferrer">{attachment.file.name}</a>
      <button onClick={onRemove} disabled={disabled} aria-label={`Remove ${attachment.file.name}`}><X size={15} /></button>
    </div>
  );
}

function SourceDetails({ message }) {
  const sourceType = message.sourceType?.toLowerCase() || "general_ai";
  return (
    <div className={`source-details source-details--${sourceType}`}>
      <strong>Source: {sourceTitles[sourceType] || "Source information unavailable"}</strong>
      {message.sourceMessage && <p>{message.sourceMessage}</p>}
      {message.sources?.map((source, index) => {
        const url = getSourceUrl(source.url);
        const uploader = source.uploaderName || (typeof source.uploadedBy === "object"
          ? source.uploadedBy?.name || source.uploadedBy?.email || source.uploadedBy?._id
          : source.uploadedBy);
        return (
          <div className="source-item" key={`${source.fileName || source.machineName || "source"}-${index}`}>
            {url ? <a href={url} target="_blank" rel="noreferrer">{source.title || url}</a>
              : <strong>{source.title || source.fileName || "Approved solution"}</strong>}
            {source.machineName && <span><b>Machine:</b> {source.machineName}</span>}
            {source.pageNumber != null && <span>Page {source.pageNumber}</span>}
            {source.sectionNumber != null && <span>Section {source.sectionNumber}</span>}
            {uploader && <span>Uploaded by {uploader}</span>}
            {source.uploadedAt && <span>Uploaded {new Date(source.uploadedAt).toLocaleString()}</span>}
            {source.updatedAt && <span>Updated {new Date(source.updatedAt).toLocaleString()}</span>}
            {source.type && <span><b>Type:</b> {source.type}</span>}
            {typeof source.score === "number" && <span><b>Match:</b> {(source.score * 100).toFixed(0)}%</span>}
            {source.attachmentId && (
              <div className="chat-attachment-actions">
                <AttachmentDownloadButton id={source.attachmentId} label="Download source" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
