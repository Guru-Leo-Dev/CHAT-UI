import { useState, useEffect, useRef, useCallback } from "react";

const COLORS = [
  "#7F77DD", "#1D9E75", "#D85A30", "#D4537E",
  "#378ADD", "#639922", "#BA7517", "#E24B4A"
];

const getAvatar = (name) => {
  const words = name.trim().split(" ");
  return words.length >= 2
    ? (words[0][0] + words[1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

const getColor = (id) => COLORS[parseInt(id, 10) % COLORS.length];

const timeAgo = (ts) => {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return "expired";
};

const expiresIn = (ts) => {
  const remaining = ts + 86400000 - Date.now();
  if (remaining <= 0) return "Expired";
  const h = Math.floor(remaining / 3600000);
  const m = Math.floor((remaining % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
};

const MOCK_USERS = [
  { id: "1", name: "Alex Rivera", username: "alexr", status: "online" },
  { id: "2", name: "Maya Chen", username: "mayac", status: "online" },
  { id: "3", name: "Jordan Park", username: "jordanp", status: "away" },
  { id: "4", name: "Sam Okafor", username: "samokafor", status: "offline" },
  { id: "5", name: "Priya Nair", username: "priyan", status: "online" },
];

const ME = { id: "0", name: "You", username: "me", status: "online" };

const INITIAL_MESSAGES = {
  "1": [
    { id: "m1", senderId: "1", text: "Hey! Are you coming to the party tonight?", ts: Date.now() - 7200000 },
    { id: "m2", senderId: "0", text: "Yes! What time does it start?", ts: Date.now() - 7000000 },
    { id: "m3", senderId: "1", text: "Around 8pm. It's at Jordan's place.", ts: Date.now() - 6800000 },
    { id: "m4", senderId: "0", text: "Perfect, see you there 🎉", ts: Date.now() - 6600000 },
  ],
  "2": [
    { id: "m5", senderId: "2", text: "Did you finish the project?", ts: Date.now() - 3600000 },
    { id: "m6", senderId: "0", text: "Almost! Just a few more tweaks.", ts: Date.now() - 3500000 },
    { id: "m7", senderId: "2", text: "Let me know if you need any help!", ts: Date.now() - 3400000 },
  ],
  "3": [
    { id: "m8", senderId: "3", text: "Coffee tomorrow morning?", ts: Date.now() - 1800000 },
    { id: "m9", senderId: "0", text: "Sure! 9am at the usual spot?", ts: Date.now() - 1700000 },
  ],
  "4": [
    { id: "m10", senderId: "4", text: "Happy birthday!! 🎂", ts: Date.now() - 900000 },
    { id: "m11", senderId: "0", text: "Thank you so much Sam!", ts: Date.now() - 850000 },
    { id: "m12", senderId: "4", text: "Hope you're having a great day!", ts: Date.now() - 800000 },
  ],
  "5": [
    { id: "m13", senderId: "5", text: "Loved your photo!", ts: Date.now() - 300000 },
  ],
  "group-1": [
    { id: "m14", senderId: "1", text: "Group trip planning! Who's in?", ts: Date.now() - 5000000 },
    { id: "m15", senderId: "2", text: "I'm in! Where are we thinking?", ts: Date.now() - 4900000 },
    { id: "m16", senderId: "3", text: "Goa sounds amazing this time of year", ts: Date.now() - 4800000 },
    { id: "m17", senderId: "0", text: "Count me in! Let's plan it out.", ts: Date.now() - 4700000 },
  ],
};

const INITIAL_THREADS = [
  { id: "1", type: "dm", participants: ["0", "1"], lastTs: Date.now() - 6600000 },
  { id: "2", type: "dm", participants: ["0", "2"], lastTs: Date.now() - 3400000 },
  { id: "3", type: "dm", participants: ["0", "3"], lastTs: Date.now() - 1700000 },
  { id: "4", type: "dm", participants: ["0", "4"], lastTs: Date.now() - 800000 },
  { id: "5", type: "dm", participants: ["0", "5"], lastTs: Date.now() - 300000 },
  {
    id: "group-1", type: "group", name: "Trip Squad 🏖️",
    participants: ["0", "1", "2", "3"], lastTs: Date.now() - 4700000
  },
];

const StatusDot = ({ status }) => {
  const colors = { online: "#1D9E75", away: "#BA7517", offline: "#B4B2A9" };
  return (
    <span style={{
      width: 9, height: 9, borderRadius: "50%",
      background: colors[status] || colors.offline,
      display: "inline-block", flexShrink: 0,
      border: "1.5px solid var(--color-background-primary)"
    }} />
  );
};

const Avatar = ({ user, size = 40, showStatus = false }) => {
  const initials = getAvatar(user.name);
  const color = getColor(user.id);
  return (
    <div style={{ position: "relative", flexShrink: 0 }}>
      <div style={{
        width: size, height: size, borderRadius: "50%",
        background: color + "22", border: `1.5px solid ${color}44`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: size * 0.35, fontWeight: 500, color,
        flexShrink: 0
      }}>
        {initials}
      </div>
      {showStatus && (
        <span style={{ position: "absolute", bottom: 0, right: 0 }}>
          <StatusDot status={user.status} />
        </span>
      )}
    </div>
  );
};

const GroupAvatar = ({ users, size = 40 }) => (
  <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
    {users.slice(0, 2).map((u, i) => (
      <div key={u.id} style={{
        position: "absolute",
        top: i === 0 ? 0 : "auto", bottom: i === 1 ? 0 : "auto",
        left: i === 0 ? 0 : "auto", right: i === 1 ? 0 : "auto",
        width: size * 0.65, height: size * 0.65, borderRadius: "50%",
        background: getColor(u.id) + "22",
        border: `1.5px solid ${getColor(u.id)}44`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: size * 0.22, fontWeight: 500, color: getColor(u.id),
      }}>
        {getAvatar(u.name)}
      </div>
    ))}
  </div>
);

const ExpiryBadge = ({ ts }) => {
  const label = expiresIn(ts);
  const isNear = ts + 86400000 - Date.now() < 3600000;
  return (
    <span style={{
      fontSize: 10, fontWeight: 500, padding: "1px 6px",
      borderRadius: 20, letterSpacing: 0.2,
      background: isNear ? "#FAEEDA" : "#E1F5EE",
      color: isNear ? "#854F0B" : "#0F6E56",
    }}>
      {label}
    </span>
  );
};

export default function MessagingApp() {
  const [threads, setThreads] = useState(INITIAL_THREADS);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [activeThread, setActiveThread] = useState(null);
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [view, setView] = useState("chats");
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimer = useRef(null);

  const allUsers = [...MOCK_USERS, ME];
  const getUserById = (id) => allUsers.find((u) => u.id === id) || { id, name: "Unknown", status: "offline" };

  const getThreadName = (thread) => {
    if (thread.type === "group") return thread.name;
    const otherId = thread.participants.find((p) => p !== "0");
    return getUserById(otherId).name;
  };

  const getThreadUser = (thread) => {
    if (thread.type === "group") return null;
    const otherId = thread.participants.find((p) => p !== "0");
    return getUserById(otherId);
  };

  const getLastMessage = (thread) => {
    const msgs = messages[thread.id] || [];
    return msgs[msgs.length - 1];
  };

  const sortedThreads = [...threads]
    .filter((t) => {
      const name = getThreadName(t).toLowerCase();
      return name.includes(search.toLowerCase());
    })
    .sort((a, b) => b.lastTs - a.lastTs);

  const activeMessages = activeThread ? (messages[activeThread.id] || []) : [];
  const activeUser = activeThread ? getThreadUser(activeThread) : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages]);

  useEffect(() => {
    if (activeThread) inputRef.current?.focus();
  }, [activeThread]);

  const simulateReply = useCallback((threadId, userName) => {
    const replies = [
      "That's great to hear!",
      "Sounds good to me 👍",
      "Let's do it!",
      "Haha absolutely!",
      "I'll let you know soon.",
      "Can't wait!",
      "That makes total sense.",
      "Yes, definitely!",
    ];
    const reply = replies[Math.floor(Math.random() * replies.length)];
    setIsTyping(true);
    typingTimer.current = setTimeout(() => {
      const newMsg = {
        id: `m-${Date.now()}`,
        senderId: threadId.replace("group-", ""),
        text: reply,
        ts: Date.now(),
      };
      setMessages((prev) => ({
        ...prev,
        [threadId]: [...(prev[threadId] || []), newMsg],
      }));
      setThreads((prev) =>
        prev.map((t) => t.id === threadId ? { ...t, lastTs: Date.now() } : t)
      );
      setIsTyping(false);
    }, 1500 + Math.random() * 1000);
  }, []);

  const sendMessage = () => {
    if (!input.trim() || !activeThread) return;
    const newMsg = {
      id: `m-${Date.now()}`,
      senderId: "0",
      text: input.trim(),
      ts: Date.now(),
    };
    setMessages((prev) => ({
      ...prev,
      [activeThread.id]: [...(prev[activeThread.id] || []), newMsg],
    }));
    setThreads((prev) =>
      prev.map((t) => t.id === activeThread.id ? { ...t, lastTs: Date.now() } : t)
    );
    setInput("");
    if (activeThread.type === "dm") {
      const otherId = activeThread.participants.find((p) => p !== "0");
      const otherUser = getUserById(otherId);
      if (otherUser.status === "online" || otherUser.status === "away") {
        simulateReply(activeThread.id, otherUser.name);
      }
    }
  };

  const startNewChat = (userId) => {
    const existing = threads.find(
      (t) => t.type === "dm" && t.participants.includes(userId) && t.participants.includes("0")
    );
    if (existing) {
      setActiveThread(existing);
    } else {
      const newThread = {
        id: userId,
        type: "dm",
        participants: ["0", userId],
        lastTs: Date.now(),
      };
      setThreads((prev) => [newThread, ...prev]);
      setMessages((prev) => ({ ...prev, [userId]: [] }));
      setActiveThread(newThread);
    }
    setShowNewChat(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  useEffect(() => () => clearTimeout(typingTimer.current), []);

  const groupMessagesByDate = (msgs) => {
    const groups = [];
    let lastDate = null;
    msgs.forEach((msg) => {
      const d = new Date(msg.ts).toDateString();
      if (d !== lastDate) {
        groups.push({ type: "date", label: d === new Date().toDateString() ? "Today" : d });
        lastDate = d;
      }
      groups.push({ type: "msg", msg });
    });
    return groups;
  };

  const isSameCluster = (msgs, idx) => {
    if (idx === 0) return false;
    const prev = msgs[idx - 1];
    const curr = msgs[idx];
    return prev.senderId === curr.senderId && curr.ts - prev.ts < 300000;
  };

  return (
    <div style={{
      display: "flex", height: "100vh", background: "var(--color-background-tertiary)",
      fontFamily: "var(--font-sans)", overflow: "hidden",
    }}>
      {/* Sidebar */}
      <div style={{
        width: 340, minWidth: 300, display: "flex", flexDirection: "column",
        background: "var(--color-background-primary)",
        borderRight: "0.5px solid var(--color-border-tertiary)",
      }}>
        {/* Sidebar Header */}
        <div style={{
          padding: "20px 16px 12px",
          borderBottom: "0.5px solid var(--color-border-tertiary)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Avatar user={ME} size={36} />
              <div>
                <div style={{ fontWeight: 500, fontSize: 15 }}>Messages</div>
                <div style={{ fontSize: 11, color: "var(--color-text-secondary)", display: "flex", alignItems: "center", gap: 4 }}>
                  <StatusDot status="online" /> Online
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowNewChat(true)}
              title="New message"
              style={{
                background: "#7F77DD", border: "none", borderRadius: 10,
                width: 34, height: 34, display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer", color: "#fff", fontSize: 18,
              }}
            >
              <i className="ti ti-edit" aria-hidden="true" />
            </button>
          </div>
          {/* Search */}
          <div style={{ position: "relative" }}>
            <i className="ti ti-search" aria-hidden="true" style={{
              position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)",
              fontSize: 15, color: "var(--color-text-tertiary)"
            }} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search conversations…"
              style={{
                width: "100%", padding: "8px 12px 8px 32px", borderRadius: 10,
                border: "0.5px solid var(--color-border-tertiary)",
                background: "var(--color-background-secondary)",
                fontSize: 13, color: "var(--color-text-primary)",
                outline: "none", boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: "flex", borderBottom: "0.5px solid var(--color-border-tertiary)",
          padding: "0 16px",
        }}>
          {["chats", "friends"].map((tab) => (
            <button
              key={tab}
              onClick={() => setView(tab)}
              style={{
                flex: 1, padding: "10px 0", fontSize: 13, fontWeight: view === tab ? 500 : 400,
                border: "none", background: "none", cursor: "pointer",
                color: view === tab ? "#7F77DD" : "var(--color-text-secondary)",
                borderBottom: view === tab ? "2px solid #7F77DD" : "2px solid transparent",
                textTransform: "capitalize", transition: "color 0.15s",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Thread List / Friends List */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          {view === "chats" ? (
            sortedThreads.length === 0 ? (
              <div style={{ padding: 32, textAlign: "center", color: "var(--color-text-tertiary)", fontSize: 13 }}>
                No conversations yet
              </div>
            ) : (
              sortedThreads.map((thread) => {
                const name = getThreadName(thread);
                const user = getThreadUser(thread);
                const lastMsg = getLastMessage(thread);
                const isActive = activeThread?.id === thread.id;
                const groupUsers = thread.type === "group"
                  ? thread.participants.filter((p) => p !== "0").map(getUserById)
                  : [];
                return (
                  <div
                    key={thread.id}
                    onClick={() => { setActiveThread(thread); setShowInfo(false); }}
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "10px 16px", cursor: "pointer", transition: "background 0.1s",
                      background: isActive ? "#7F77DD11" : "transparent",
                      borderLeft: isActive ? "2px solid #7F77DD" : "2px solid transparent",
                    }}
                  >
                    {user
                      ? <Avatar user={user} size={46} showStatus />
                      : <GroupAvatar users={groupUsers} size={46} />
                    }
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                        <span style={{ fontWeight: 500, fontSize: 14, color: "var(--color-text-primary)" }}>{name}</span>
                        {lastMsg && (
                          <span style={{ fontSize: 11, color: "var(--color-text-tertiary)", flexShrink: 0, marginLeft: 4 }}>
                            {timeAgo(lastMsg.ts)}
                          </span>
                        )}
                      </div>
                      {lastMsg && (
                        <div style={{ fontSize: 12, color: "var(--color-text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 1 }}>
                          {lastMsg.senderId === "0" ? "You: " : ""}
                          {lastMsg.text}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )
          ) : (
            <div style={{ padding: "8px 0" }}>
              {MOCK_USERS.map((user) => (
                <div
                  key={user.id}
                  onClick={() => { startNewChat(user.id); setView("chats"); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 16px", cursor: "pointer",
                  }}
                >
                  <Avatar user={user} size={42} showStatus />
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 14 }}>{user.name}</div>
                    <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>@{user.username}</div>
                  </div>
                  <div style={{ marginLeft: "auto" }}>
                    <StatusDot status={user.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      {activeThread ? (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          {/* Chat Header */}
          <div style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "14px 20px",
            background: "var(--color-background-primary)",
            borderBottom: "0.5px solid var(--color-border-tertiary)",
          }}>
            <button
              onClick={() => setActiveThread(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-text-secondary)", fontSize: 20, display: "flex" }}
              title="Back"
            >
              <i className="ti ti-arrow-left" aria-hidden="true" />
            </button>
            {activeUser
              ? <Avatar user={activeUser} size={38} showStatus />
              : (() => {
                const gUsers = activeThread.participants.filter((p) => p !== "0").map(getUserById);
                return <GroupAvatar users={gUsers} size={38} />;
              })()
            }
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 500, fontSize: 15 }}>{getThreadName(activeThread)}</div>
              {activeUser && (
                <div style={{ fontSize: 12, color: activeUser.status === "online" ? "#1D9E75" : "var(--color-text-secondary)" }}>
                  {activeUser.status === "online" ? "Active now" : activeUser.status}
                </div>
              )}
              {activeThread.type === "group" && (
                <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
                  {activeThread.participants.length} members
                </div>
              )}
            </div>
            <button
              onClick={() => setShowInfo((v) => !v)}
              style={{
                background: showInfo ? "#7F77DD11" : "none",
                border: showInfo ? "0.5px solid #7F77DD44" : "none",
                borderRadius: 8, cursor: "pointer",
                color: showInfo ? "#7F77DD" : "var(--color-text-secondary)",
                fontSize: 20, display: "flex", padding: 6,
              }}
              title="Info"
            >
              <i className="ti ti-info-circle" aria-hidden="true" />
            </button>
          </div>

          <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
            {/* Messages */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
              <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
                {groupMessagesByDate(activeMessages).map((item, idx) => {
                  if (item.type === "date") {
                    return (
                      <div key={`date-${idx}`} style={{
                        textAlign: "center", margin: "16px 0 8px",
                        fontSize: 11, color: "var(--color-text-tertiary)",
                        display: "flex", alignItems: "center", gap: 8,
                      }}>
                        <div style={{ flex: 1, height: 0, borderTop: "0.5px solid var(--color-border-tertiary)" }} />
                        {item.label}
                        <div style={{ flex: 1, height: 0, borderTop: "0.5px solid var(--color-border-tertiary)" }} />
                      </div>
                    );
                  }
                  const { msg } = item;
                  const isMe = msg.senderId === "0";
                  const sender = getUserById(msg.senderId);
                  const msgIdx = activeMessages.findIndex((m) => m.id === msg.id);
                  const cluster = isSameCluster(activeMessages, msgIdx);
                  const color = getColor(msg.senderId);

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: "flex",
                        flexDirection: isMe ? "row-reverse" : "row",
                        alignItems: "flex-end",
                        gap: 8,
                        marginBottom: cluster ? 2 : 10,
                        marginTop: cluster ? 0 : 4,
                      }}
                    >
                      {!isMe && !cluster && <Avatar user={sender} size={28} />}
                      {!isMe && cluster && <div style={{ width: 28, flexShrink: 0 }} />}
                      <div style={{ maxWidth: "62%", display: "flex", flexDirection: "column", alignItems: isMe ? "flex-end" : "flex-start" }}>
                        {!isMe && !cluster && activeThread.type === "group" && (
                          <span style={{ fontSize: 11, color, fontWeight: 500, marginBottom: 3, paddingLeft: 2 }}>
                            {sender.name}
                          </span>
                        )}
                        <div
                          title={new Date(msg.ts).toLocaleTimeString()}
                          style={{
                            padding: "9px 13px",
                            borderRadius: isMe
                              ? (cluster ? "16px 4px 4px 16px" : "16px 4px 16px 16px")
                              : (cluster ? "4px 16px 16px 4px" : "4px 16px 16px 16px"),
                            background: isMe ? "#7F77DD" : "var(--color-background-secondary)",
                            color: isMe ? "#fff" : "var(--color-text-primary)",
                            fontSize: 14, lineHeight: 1.5,
                            border: isMe ? "none" : "0.5px solid var(--color-border-tertiary)",
                          }}
                        >
                          {msg.text}
                        </div>
                        {!cluster && (
                          <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 3 }}>
                            <ExpiryBadge ts={msg.ts} />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {isTyping && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    {activeUser && <Avatar user={activeUser} size={28} />}
                    <div style={{
                      padding: "10px 14px", borderRadius: "4px 16px 16px 4px",
                      background: "var(--color-background-secondary)",
                      border: "0.5px solid var(--color-border-tertiary)",
                      display: "flex", gap: 4, alignItems: "center"
                    }}>
                      {[0, 1, 2].map((i) => (
                        <div key={i} style={{
                          width: 6, height: 6, borderRadius: "50%",
                          background: "var(--color-text-tertiary)",
                          animation: "bounce 1.2s ease-in-out infinite",
                          animationDelay: `${i * 0.2}s`,
                        }} />
                      ))}
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div style={{
                padding: "12px 20px",
                background: "var(--color-background-primary)",
                borderTop: "0.5px solid var(--color-border-tertiary)",
                display: "flex", alignItems: "center", gap: 10,
              }}>
                <div style={{
                  flex: 1, display: "flex", alignItems: "center",
                  background: "var(--color-background-secondary)",
                  border: "0.5px solid var(--color-border-tertiary)",
                  borderRadius: 22, padding: "0 14px", gap: 8,
                }}>
                  <input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={`Message ${getThreadName(activeThread)}…`}
                    style={{
                      flex: 1, border: "none", background: "none",
                      fontSize: 14, color: "var(--color-text-primary)",
                      outline: "none", padding: "10px 0",
                    }}
                  />
                  {["😊", "👍", "❤️"].map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => setInput((v) => v + emoji)}
                      style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, padding: "0 1px", lineHeight: 1 }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <button
                  onClick={sendMessage}
                  disabled={!input.trim()}
                  style={{
                    width: 40, height: 40, borderRadius: "50%",
                    background: input.trim() ? "#7F77DD" : "var(--color-background-secondary)",
                    border: input.trim() ? "none" : "0.5px solid var(--color-border-tertiary)",
                    cursor: input.trim() ? "pointer" : "default",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    color: input.trim() ? "#fff" : "var(--color-text-tertiary)",
                    fontSize: 18, transition: "all 0.15s", flexShrink: 0,
                  }}
                >
                  <i className="ti ti-send" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Info Panel */}
            {showInfo && (
              <div style={{
                width: 260, borderLeft: "0.5px solid var(--color-border-tertiary)",
                background: "var(--color-background-primary)", padding: "20px 16px",
                overflowY: "auto",
              }}>
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  {activeUser
                    ? <Avatar user={activeUser} size={64} showStatus />
                    : (() => {
                      const gUsers = activeThread.participants.filter((p) => p !== "0").map(getUserById);
                      return <GroupAvatar users={gUsers} size={64} />;
                    })()
                  }
                  <div style={{ marginTop: 8, fontWeight: 500, fontSize: 16 }}>
                    {getThreadName(activeThread)}
                  </div>
                  {activeUser && (
                    <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginTop: 2 }}>
                      @{activeUser.username}
                    </div>
                  )}
                </div>

                {activeThread.type === "group" && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Members
                    </div>
                    {activeThread.participants.map((pid) => {
                      const u = getUserById(pid);
                      return (
                        <div key={pid} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                          <Avatar user={u} size={30} showStatus />
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 500 }}>{u.name}</div>
                            {pid === "0" && <div style={{ fontSize: 11, color: "#7F77DD" }}>You</div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Message expiry
                  </div>
                  <div style={{
                    padding: "10px 12px", borderRadius: 10,
                    background: "var(--color-background-secondary)",
                    border: "0.5px solid var(--color-border-tertiary)",
                    fontSize: 12, color: "var(--color-text-secondary)", lineHeight: 1.6,
                  }}>
                    <i className="ti ti-clock" aria-hidden="true" style={{ marginRight: 5, color: "#BA7517" }} />
                    Messages in this chat are automatically deleted 24 hours after they're sent to keep your conversations private.
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", fontWeight: 500, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    Recent messages
                  </div>
                  {activeMessages.slice(-5).reverse().map((msg) => (
                    <div key={msg.id} style={{ marginBottom: 10, borderLeft: `2px solid ${getColor(msg.senderId)}44`, paddingLeft: 8 }}>
                      <div style={{ fontSize: 11, color: "var(--color-text-tertiary)", marginBottom: 2 }}>
                        {getUserById(msg.senderId).name} · {timeAgo(msg.ts)}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--color-text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div style={{
          flex: 1, display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          gap: 12, color: "var(--color-text-tertiary)",
        }}>
          <div style={{ fontSize: 48, opacity: 0.3 }}>
            <i className="ti ti-message-circle" aria-hidden="true" />
          </div>
          <div style={{ fontSize: 16, fontWeight: 500, color: "var(--color-text-secondary)" }}>
            Your messages
          </div>
          <div style={{ fontSize: 13, maxWidth: 260, textAlign: "center", lineHeight: 1.6 }}>
            Pick a conversation to start chatting. Messages vanish after 24 hours.
          </div>
          <button
            onClick={() => setShowNewChat(true)}
            style={{
              marginTop: 8, padding: "9px 20px", borderRadius: 10,
              background: "#7F77DD", color: "#fff", border: "none",
              fontSize: 14, fontWeight: 500, cursor: "pointer",
            }}
          >
            Send a message
          </button>
        </div>
      )}

      {/* New Chat Modal */}
      {showNewChat && (
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setShowNewChat(false); }}
          style={{
            position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(0,0,0,0.3)", zIndex: 100,
          }}
        >
          <div style={{
            background: "var(--color-background-primary)",
            borderRadius: 16, padding: 24, width: 340,
            boxShadow: "0 8px 32px rgba(0,0,0,0.12)",
            border: "0.5px solid var(--color-border-tertiary)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <span style={{ fontWeight: 500, fontSize: 16 }}>New message</span>
              <button onClick={() => setShowNewChat(false)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--color-text-secondary)", display: "flex" }}>
                <i className="ti ti-x" aria-hidden="true" />
              </button>
            </div>
            <div style={{ fontSize: 12, color: "var(--color-text-tertiary)", marginBottom: 12 }}>
              Choose someone to message
            </div>
            {MOCK_USERS.map((user) => (
              <div
                key={user.id}
                onClick={() => { startNewChat(user.id); setView("chats"); }}
                style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 8px", borderRadius: 10, cursor: "pointer",
                  transition: "background 0.1s",
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = "var(--color-background-secondary)"}
                onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}
              >
                <Avatar user={user} size={40} showStatus />
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>@{user.username}</div>
                </div>
                <div style={{ marginLeft: "auto", fontSize: 12, color: "var(--color-text-tertiary)" }}>
                  {user.status}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-5px); }
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: var(--color-border-secondary); border-radius: 4px; }
        input::placeholder { color: var(--color-text-tertiary); }
      `}</style>
    </div>
  );
}
