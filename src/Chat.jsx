
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "./Chat.css";

// Get logged-in user
const getLoggedInUser = () => {
  try {
    return JSON.parse(localStorage.getItem("clothswapUser") || "null");
  } catch {
    return null;
  }
};

const getItemName = (item) => {
  if (!item) return "Clothing item";
  if (typeof item === "string") return item;
  return item.name || item.title || "Clothing item";
};

const formatTime = (dateValue) => {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Format a request from MongoDB
const formatConversation = (request, currentUserId, isSent) => {
  const requesterId = String(request.requesterId || "");
  const ownerId = String(request.ownerId || "");

  const isRequester = requesterId === currentUserId;

  return {
    id: String(request._id || request.id),
    partner: isRequester
      ? request.ownerName || "Swap Partner"
      : request.requesterName || "Swap Partner",
    requestedItem: getItemName(request.requestedItem),
    offeredItem: getItemName(request.offeredItem),
    status: request.status,
  };
};

// Format messages from MongoDB
const formatMessage = (message) => ({
  id: String(message._id || message.id),
  senderId: String(message.senderId || ""),
  senderName: message.senderName || "Member",
  text: message.text || "",
  createdAt: message.createdAt,
});

const getUnreadCount = (
  messages,
  currentUserId,
  lastRead
) => {
  return messages.filter((message) => {
    const isMine =
      String(message.senderId) === String(currentUserId);

    return (
      !isMine &&
      new Date(message.createdAt).getTime() > lastRead
    );
  }).length;
};

function Chat() {
  const [searchParams, setSearchParams] = useSearchParams();

  const loggedInUser = getLoggedInUser();

  // Use the actual MongoDB user ID
  const currentUserId = String(loggedInUser?.id || "");
  const currentUserName = loggedInUser?.name || "Member";

  const [conversations, setConversations] = useState([]);
  const [messageCache, setMessageCache] = useState({});
  const [search, setSearch] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [sending, setSending] = useState(false);

  const messageAreaRef = useRef(null);

  const requestId = searchParams.get("requestId");

  const selectedConversation =
    conversations.find((item) => item.id === requestId) ||
    conversations[0];

  const messages = selectedConversation
    ? messageCache[selectedConversation.id] || []
    : [];

  // Load accepted conversations and their messages from MongoDB
  useEffect(() => {
    if (!currentUserId) return;

    let active = true;

    const refreshChat = async () => {
      try {
        const [sentResponse, receivedResponse] =
          await Promise.all([
            fetch(
              `/api/swap-requests/sent/${encodeURIComponent(currentUserId)}`
            ),
            fetch(
              `/api/swap-requests/received/${encodeURIComponent(currentUserId)}`
            ),
          ]);

        if (!sentResponse.ok || !receivedResponse.ok) {
          throw new Error("Could not load swap requests.");
        }

        const sentData = await sentResponse.json();
        const receivedData = await receivedResponse.json();

        const sentRequests = sentData.requests || [];
        const receivedRequests = receivedData.requests || [];

        const allRequests = [
          ...sentRequests,
          ...receivedRequests,
        ];

        const uniqueRequests = new Map();

        allRequests.forEach((request) => {
          if (
            request.status === "Accepted" &&
            (request._id || request.id)
          ) {
            uniqueRequests.set(
              String(request._id || request.id),
              request
            );
          }
        });

        const acceptedRequests = Array.from(
          uniqueRequests.values()
        );

        const formattedConversations = acceptedRequests.map(
          (request) => ({
            ...formatConversation(
              request,
              currentUserId,
              sentRequests.includes(request)
            ),
          })
        );

        if (!active) return;

        setConversations(formattedConversations);

        // Load messages for every accepted conversation
        const messageResults = await Promise.all(
          formattedConversations.map(async (conversation) => {
            try {
              const response = await fetch(
                `/api/messages/${encodeURIComponent(conversation.id)}`
              );

              if (!response.ok) return [conversation.id, []];

              const data = await response.json();

              return [
                conversation.id,
                (data.messages || []).map(formatMessage),
              ];
            } catch {
              return [conversation.id, []];
            }
          })
        );

        if (!active) return;

        const updatedCache = {};

        messageResults.forEach(([id, conversationMessages]) => {
          updatedCache[id] = conversationMessages;
        });

        setMessageCache(updatedCache);
      } catch (error) {
        console.error("Chat loading error:", error);
      }
    };

    refreshChat();

    const interval = setInterval(refreshChat, 2000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [currentUserId]);

  // Select the first conversation when no request is selected
  useEffect(() => {
    if (
      selectedConversation &&
      requestId !== selectedConversation.id
    ) {
      setSearchParams(
        { requestId: selectedConversation.id },
        { replace: true }
      );
    }
  }, [selectedConversation?.id, requestId, setSearchParams]);

  // Mark selected conversation as read
  useEffect(() => {
    if (selectedConversation && currentUserId) {
      localStorage.setItem(
        `clothswapLastRead_${currentUserId}_${selectedConversation.id}`,
        String(Date.now())
      );
    }

    setMessageInput("");
  }, [selectedConversation?.id, currentUserId]);

  // Scroll to latest message
  useEffect(() => {
    if (messageAreaRef.current) {
      messageAreaRef.current.scrollTop =
        messageAreaRef.current.scrollHeight;
    }
  }, [messages]);

  const openConversation = (id) => {
    setSearchParams({ requestId: id });
  };

  // Send message to MongoDB
  const sendMessage = async (event) => {
    event.preventDefault();

    const text = messageInput.trim();

    if (
      !text ||
      !selectedConversation ||
      !currentUserId ||
      sending
    ) {
      return;
    }

    setSending(true);

    try {
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requestId: selectedConversation.id,
          senderId: currentUserId,
          senderName: currentUserName,
          text,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Could not send message."
        );
      }

      const savedMessage = formatMessage(data.message);

      setMessageCache((previous) => ({
        ...previous,
        [selectedConversation.id]: [
          ...(previous[selectedConversation.id] || []),
          savedMessage,
        ],
      }));

      setMessageInput("");

      localStorage.setItem(
        `clothswapLastRead_${currentUserId}_${selectedConversation.id}`,
        String(Date.now())
      );
    } catch (error) {
      console.error("Send message error:", error);
      alert(error.message || "Could not send your message.");
    } finally {
      setSending(false);
    }
  };

  const filteredConversations = conversations
    .filter((conversation) =>
      conversation.partner
        .toLowerCase()
        .includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const messagesA = messageCache[a.id] || [];
      const messagesB = messageCache[b.id] || [];

      const latestA = messagesA[messagesA.length - 1];
      const latestB = messagesB[messagesB.length - 1];

      return (
        new Date(latestB?.createdAt || 0) -
        new Date(latestA?.createdAt || 0)
      );
    });

  const getConversationUnread = (conversation) => {
    const lastRead = Number(
      localStorage.getItem(
        `clothswapLastRead_${currentUserId}_${conversation.id}`
      ) || 0
    );

    return getUnreadCount(
      messageCache[conversation.id] || [],
      currentUserId,
      lastRead
    );
  };

  const totalUnread = conversations.reduce(
    (total, conversation) =>
      total + getConversationUnread(conversation),
    0
  );

  if (!loggedInUser) {
    return (
      <div className="container py-5 text-center">
        <h3>Please login to view your messages.</h3>

        <Link to="/login" className="btn btn-success mt-3">
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <div className="container py-4">

        <div className="chat-topbar">
          <div>
            <span className="chat-eyebrow">
              CLOTHSWAP COMMUNITY
            </span>

            <h2 className="chat-page-title">Messages</h2>

            <p className="text-muted mb-0">
              Connect with your clothing swap partners.
            </p>
          </div>

          <Link to="/dashboard" className="btn chat-back-btn">
            ← Dashboard
          </Link>
        </div>

        <div className="chat-inbox">

          {/* LEFT CHAT LIST */}

          <div className="chat-list-panel">
            <div className="chat-list-heading">

              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Your Chats</h5>

                <span className="chat-count">
                  {conversations.length}
                </span>
              </div>

              {totalUnread > 0 && (
                <p className="chat-unread-summary">
                  {totalUnread} unread message
                  {totalUnread !== 1 ? "s" : ""}
                </p>
              )}

              <input
                type="text"
                className="form-control chat-search"
                placeholder="Search conversations..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <div className="chat-list">

              {filteredConversations.length === 0 ? (
                <div className="chat-empty-list">
                  <div className="empty-chat-icon">💬</div>

                  <h6>
                    {conversations.length === 0
                      ? "No conversations yet"
                      : "No chats found"}
                  </h6>

                  <p>
                    {conversations.length === 0
                      ? "Accept a swap request to start chatting with a member."
                      : "Try searching with another name."}
                  </p>

                  {conversations.length === 0 && (
                    <Link
                      to="/browse"
                      className="chat-browse-link"
                    >
                      Explore Clothes →
                    </Link>
                  )}
                </div>
              ) : (
                filteredConversations.map((conversation) => {
                  const conversationMessages =
                    messageCache[conversation.id] || [];

                  const latest =
                    conversationMessages[
                      conversationMessages.length - 1
                    ];

                  const unread =
                    getConversationUnread(conversation);

                  const isActive =
                    selectedConversation?.id === conversation.id;

                  return (
                    <button
                      type="button"
                      key={conversation.id}
                      className={`chat-person ${
                        isActive ? "active" : ""
                      }`}
                      onClick={() =>
                        openConversation(conversation.id)
                      }
                    >
                      <div className="chat-avatar">
                        {conversation.partner.charAt(0).toUpperCase()}
                      </div>

                      <div className="chat-person-info">

                        <div className="chat-person-top">
                          <strong>{conversation.partner}</strong>

                          <small>
                            {latest
                              ? formatTime(latest.createdAt)
                              : ""}
                          </small>
                        </div>

                        <div className="chat-preview-row">
                          <p>
                            {latest
                              ? latest.text
                              : "Start a conversation"}
                          </p>

                          {unread > 0 && (
                            <span className="chat-unread-badge">
                              {unread}
                            </span>
                          )}
                        </div>

                      </div>
                    </button>
                  );
                })
              )}

            </div>
          </div>

          {/* RIGHT CHAT WINDOW */}

          <div className="chat-conversation-panel">

            {selectedConversation ? (
              <>

                <div className="conversation-header">
                  <div className="chat-avatar">
                    {selectedConversation.partner.charAt(0).toUpperCase()}
                  </div>

                  <div className="conversation-user">
                    <h5>{selectedConversation.partner}</h5>

                    <span>
                      <span className="online-dot"></span>
                      Accepted swap partner
                    </span>
                  </div>
                </div>

                <div className="swap-info">
                  <div className="swap-info-icon">♻️</div>

                  <div>
                    <strong>Your Swap</strong>

                    <p>
                      {selectedConversation.offeredItem}
                      {" ↔ "}
                      {selectedConversation.requestedItem}
                    </p>
                  </div>
                </div>

                <div
                  className="message-area"
                  ref={messageAreaRef}
                >
                  <div className="chat-date-label">
                    Your conversation
                  </div>

                  {messages.length === 0 ? (
                    <div className="no-messages">
                      <div>👋</div>

                      <h6>Say hello!</h6>

                      <p>
                        Start a conversation about your clothing swap.
                      </p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const isMine =
                        String(message.senderId) === currentUserId;

                      return (
                        <div
                          key={message.id}
                          className={`message-row ${
                            isMine ? "sent" : "received"
                          }`}
                        >
                          <div className="message-bubble">

                            {!isMine && (
                              <small className="d-block fw-semibold mb-1">
                                {message.senderName ||
                                  selectedConversation.partner}
                              </small>
                            )}

                            <p>{message.text}</p>

                            <small>
                              {formatTime(message.createdAt)}
                            </small>

                          </div>
                        </div>
                      );
                    })
                  )}

                </div>

                <form
                  className="message-input-area"
                  onSubmit={sendMessage}
                >
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Write a message..."
                    value={messageInput}
                    onChange={(event) =>
                      setMessageInput(event.target.value)
                    }
                  />

                  <button
                    type="submit"
                    className="btn chat-send-btn"
                    disabled={!messageInput.trim() || sending}
                  >
                    {sending ? "Sending..." : "Send"}{" "}
                    <span>➤</span>
                  </button>
                </form>

              </>
            ) : (
              <div className="no-conversation-selected">
                <div>💬</div>

                <h4>Your messages</h4>

                <p>
                  Accept a swap request to see your conversations here.
                </p>

                <Link
                  to="/browse"
                  className="chat-browse-link"
                >
                  Browse Clothes →
                </Link>
              </div>
            )}

          </div>
        </div>

        <p className="chat-footer-note">
          <span>♻</span> Good conversations make better swaps.
        </p>

      </div>
    </div>
  );
}

export default Chat;
