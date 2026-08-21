import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  Plus,
  Search,
  Send,
  Paperclip,
  LogOut,
  MessageSquare,
  Settings,
  Wrench,
} from "lucide-react";
import {
  getMachines,
  sendChatMessage,
  getChatSessions,
  getSessionMessages,
  submitChatFeedback,
} from "../features/chat/chatService";
import "./assistant-chatpage.css";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { logout } from "../features/auth/authSlice";

const AssistantChatPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const [machines, setMachines] = useState([]);
  const [selectedMachineId, setSelectedMachineId] = useState("");

  const [currentSessionId, setCurrentSessionId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [machinesLoading, setMachinesLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [recentChats, setRecentChats] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [activeSessionLoading, setActiveSessionLoading] = useState(false);

  const [feedbackLoadingMessageId, setFeedbackLoadingMessageId] =
    useState(null);
  const [submittedFeedbackMessageIds, setSubmittedFeedbackMessageIds] =
    useState([]);

  const messagesAreaRef = useRef(null);

  const suggestions = [
    {
      title: "Machine not starting",
      description: "Get possible causes and checks",
    },
    {
      title: "Pressure is low",
      description: "Troubleshoot hydraulic pressure",
    },
    {
      title: "Motor overheating",
      description: "Find electrical/mechanical causes",
    },
  ];

  const loadSessions = async () => {
    try {
      setSessionsLoading(true);

      const sessions = await getChatSessions();
      setRecentChats(sessions);
    } catch (error) {
      console.log("Sessions fetch error:", error);
      setRecentChats([]);
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadInitialData = async () => {
      try {
        const machineList = await getMachines();

        if (isMounted) {
          setMachines(machineList);

          if (machineList.length > 0) {
            setSelectedMachineId(machineList[0]._id);
          }

          setMachinesLoading(false);
        }
      } catch (error) {
        console.log("Machine load error:", error);

        if (isMounted) {
          const message =
            error.response?.data?.error ||
            error.response?.data?.message ||
            "Failed to load machines";

          setErrorMessage(message);
          setMachinesLoading(false);
        }
      }

      try {
        const sessions = await getChatSessions();

        if (isMounted) {
          setRecentChats(sessions);
          setSessionsLoading(false);
        }
      } catch (error) {
        console.log("Sessions load error:", error);

        if (isMounted) {
          setRecentChats([]);
          setSessionsLoading(false);
        }
      }
    };

    loadInitialData();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/");
  };

  const handleNewChat = () => {
    setMessages([]);
    setCurrentSessionId(null);
    setMessage("");
    setErrorMessage("");

    setTimeout(() => {
      messagesAreaRef.current?.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    }, 100);
  };

  const handleSuggestionClick = (text) => {
    setMessage(text);
  };

  const handleOpenSession = async (session) => {
    try {
      setActiveSessionLoading(true);
      setErrorMessage("");

      setCurrentSessionId(session.sessionId);

      if (session.machineId) {
        const machineId =
          typeof session.machineId === "object"
            ? session.machineId._id
            : session.machineId;

        setSelectedMachineId(machineId);
      }

      const oldMessages = await getSessionMessages(session.sessionId);

      const formattedMessages = oldMessages.map((item) => ({
        id: item._id,
        role: item.role,
        content: item.content,
        canSubmitFeedback: false,
      }));

      setMessages(formattedMessages);

      setTimeout(() => {
        messagesAreaRef.current?.scrollTo({
          top: 0,
          behavior: "smooth",
        });
      }, 100);
    } catch (error) {
      console.log("Open session error:", error);

      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to open chat history";

      setErrorMessage(message);
    } finally {
      setActiveSessionLoading(false);
    }
  };

  const handleSubmitFeedback = async (assistantMessage, engineerFeedback) => {
    if (!currentSessionId) {
      setErrorMessage("Please wait. Chat session is not ready yet.");
      return;
    }

    const assistantIndex = messages.findIndex(
      (item) => item.id === assistantMessage.id,
    );

    const previousUserMessage = [...messages]
      .slice(0, assistantIndex)
      .reverse()
      .find((item) => item.role === "user");

    if (!previousUserMessage) {
      setErrorMessage("Could not find question for this answer.");
      return;
    }

    try {
      setFeedbackLoadingMessageId(assistantMessage.id);
      setErrorMessage("");

      const loggedInUser = JSON.parse(localStorage.getItem("user"));
      const companyId = loggedInUser?.companyId;

      await submitChatFeedback({
        sessionId: currentSessionId,
        companyId,
        question: previousUserMessage.content,
        answer: assistantMessage.content,
        engineerFeedback,
        conversation: messages.map((item) => ({
          role: item.role,
          content: item.content,
          createdAt: new Date(),
        })),
      });

      setSubmittedFeedbackMessageIds((previous) => [
        ...previous,
        assistantMessage.id,
      ]);
    } catch (error) {
      console.log("Submit feedback error:", error);

      const message =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to submit feedback";

      setErrorMessage(message);
    } finally {
      setFeedbackLoadingMessageId(null);
    }
  };

  const handleSend = async () => {
    const cleanMessage = message.trim();

    if (!cleanMessage) return;

    if (!selectedMachineId) {
      setErrorMessage("Please select a machine before sending message.");
      return;
    }

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: cleanMessage,
      canSubmitFeedback: false,
    };

    setMessages((previousMessages) => [
      ...previousMessages.map((item) => ({
        ...item,
        canSubmitFeedback: false,
      })),
      userMessage,
    ]);
    setMessage("");
    setLoading(true);
    setErrorMessage("");

    try {
      const data = await sendChatMessage({
        message: cleanMessage,
        machineId: selectedMachineId,
        sessionId: currentSessionId,
      });

      if (data.sessionId) {
        setCurrentSessionId(data.sessionId);
      }

      loadSessions();

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: data.reply || data.error || "No reply received.",
        title: data.title,
        retrievalQuery: data.retrievalQuery,
        usedKnowledge: data.usedKnowledge,
        sourceType: data.sourceType,
        sourceMessage: data.sourceMessage,
        canSubmitFeedback: true,
      };

      setMessages((previousMessages) => [
        ...previousMessages,
        assistantMessage,
      ]);
    } catch (error) {
      console.log("Chat error:", error);

      const errorText =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Something went wrong while sending message.";

      const assistantErrorMessage = {
        id: Date.now() + 2,
        role: "assistant",
        content: errorText,
        isError: true,
      };

      setMessages((previousMessages) => [
        ...previousMessages,
        assistantErrorMessage,
      ]);
    } finally {
      setLoading(false);
    }
  };

  const latestAssistantMessage = [...messages]
    .reverse()
    .find(
      (item) =>
        item.role === "assistant" && !item.isError && item.canSubmitFeedback,
    );

  return (
    <div className="chat-page">
      <aside className="chat-sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Bot size={28} />
          </div>

          <div>
            <h2>SmartAssist</h2>
            <p>AI Knowledge Assistant</p>
          </div>
        </div>

        <button className="new-chat-btn" onClick={handleNewChat}>
          <Plus size={20} />
          New Chat
        </button>

        <div className="sidebar-search">
          <Search size={18} />
          <input type="text" placeholder="Search chats" />
        </div>

        <div className="recent-section">
          <p className="section-label">Recent Chats</p>

          {sessionsLoading ? (
            <p className="sidebar-small-text">Loading chats...</p>
          ) : recentChats.length === 0 ? (
            <p className="sidebar-small-text">No recent chats yet</p>
          ) : (
            recentChats.map((session) => (
              <button
                className={`recent-chat-item ${
                  currentSessionId === session.sessionId ? "active" : ""
                }`}
                key={session.sessionId}
                onClick={() => handleOpenSession(session)}
              >
                <MessageSquare size={18} />
                <span>{session.title || "Untitled Chat"}</span>
              </button>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <button className="sidebar-footer-btn">
            <Settings size={19} />
            Settings
          </button>

          <button className="sidebar-footer-btn logout" onClick={handleLogout}>
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      <main className="chat-main">
        <header className="chat-topbar">
          <div>
            <h1>Chat Assistant</h1>
            <p>Ask machine issues and get troubleshooting support</p>
          </div>

          <div className="machine-select-control">
            <Wrench size={19} />

            <select
              value={selectedMachineId}
              onChange={(e) => setSelectedMachineId(e.target.value)}
              disabled={machinesLoading}
            >
              <option value="">
                {machinesLoading ? "Loading machines..." : "Select Machine"}
              </option>

              {machines.map((machine) => (
                <option key={machine._id} value={machine._id}>
                  {machine.machineName || machine.name || "Unnamed Machine"}
                </option>
              ))}
            </select>
          </div>
        </header>

        {errorMessage && (
          <div className="chat-error-banner">{errorMessage}</div>
        )}

        {messages.length === 0 ? (
          <section className="chat-home-content">
            <div className="home-bot-circle">
              <Bot size={48} />
            </div>

            <h2>How can I help you today?</h2>

            <p className="home-description">
              Describe your machine issue, error, sound, pressure problem, or
              upload an image for assistance.
            </p>

            <div className="suggestion-grid">
              {suggestions.map((item, index) => (
                <button
                  className="suggestion-card"
                  key={index}
                  onClick={() => handleSuggestionClick(item.title)}
                >
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="messages-area" ref={messagesAreaRef}>
            {activeSessionLoading && (
              <div className="history-loading">Loading chat history...</div>
            )}

            {messages.map((item) => (
              <div
                className={`message-row ${
                  item.role === "user" ? "user-row" : "assistant-row"
                }`}
                key={item.id}
              >
                {item.role === "assistant" && (
                  <div className="message-avatar">
                    <Bot size={20} />
                  </div>
                )}

                <div
                  className={`message-bubble ${
                    item.role === "user" ? "user-bubble" : "assistant-bubble"
                  } ${item.isError ? "error-bubble" : ""}`}
                >
                  {item.role === "assistant" ? (
                    <div className="markdown-content">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {item.content}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p>{item.content}</p>
                  )}

                  {item.role === "assistant" && (
                    <div className="response-meta">
                      {item.usedKnowledge && (
                        <span className="meta-pill">Internal Knowledge</span>
                      )}

                      {item.sourceType && (
                        <span className="meta-pill light">
                          {item.sourceType}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="message-row assistant-row">
                <div className="message-avatar">
                  <Bot size={20} />
                </div>

                <div className="message-bubble assistant-bubble">
                  <p className="typing-text">SmartAssist is thinking...</p>
                </div>
              </div>
            )}
          </section>
        )}

        <div className="chat-input-wrapper">
          {latestAssistantMessage &&
            !loading &&
            !submittedFeedbackMessageIds.includes(
              latestAssistantMessage.id,
            ) && (
              <div className="final-feedback-bar">
                <button
                  className="final-feedback-btn"
                  disabled={
                    feedbackLoadingMessageId === latestAssistantMessage.id
                  }
                  onClick={() =>
                    handleSubmitFeedback(latestAssistantMessage, "correct")
                  }
                >
                  Solved my issue - Send latest answer for Review
                </button>
              </div>
            )}

          {latestAssistantMessage &&
            submittedFeedbackMessageIds.includes(latestAssistantMessage.id) && (
              <div className="final-feedback-bar">
                <span className="feedback-submitted-text">
                  Latest helpful answer submitted for manager review
                </span>
              </div>
            )}

          <div className="chat-input-box">
            <button className="attach-btn">
              <Paperclip size={22} />
            </button>

            <input
              type="text"
              placeholder="Describe your issue..."
              value={message}
              disabled={loading}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleSend();
                }
              }}
            />

            <button
              className="send-btn"
              onClick={handleSend}
              disabled={loading}
            >
              <Send size={22} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AssistantChatPage;
