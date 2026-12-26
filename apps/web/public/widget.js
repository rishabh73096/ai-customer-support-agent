(function () {
  if (typeof window === "undefined" || window.__RISHO_WIDGET_LOADED__) return;
  window.__RISHO_WIDGET_LOADED__ = true;

  var scriptEl = document.currentScript;
  if (!scriptEl) return;

  var PUBLIC_KEY = scriptEl.getAttribute("data-key") || "";
  var API_URL = (scriptEl.getAttribute("data-api-url") || "").replace(/\/+$/, "");

  if (!PUBLIC_KEY || !API_URL) {
    console.warn("[Risho Widget] Missing data-key or data-api-url attribute.");
    return;
  }

  var VISITOR_STORAGE_KEY = "risho_widget_visitor_id";
  var CONV_STORAGE_KEY = "risho_widget_conv_" + PUBLIC_KEY;

  function getVisitorId() {
    try {
      var id = localStorage.getItem(VISITOR_STORAGE_KEY);
      if (!id) {
        id = "vis_" + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
        localStorage.setItem(VISITOR_STORAGE_KEY, id);
      }
      return id;
    } catch {
      return "vis_" + Math.random().toString(36).slice(2, 11);
    }
  }

  function getSavedConversationId() {
    try {
      return localStorage.getItem(CONV_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  }

  function saveConversationId(id) {
    try {
      if (id) localStorage.setItem(CONV_STORAGE_KEY, id);
      else localStorage.removeItem(CONV_STORAGE_KEY);
    } catch {}
  }

  var visitorId = getVisitorId();
  var conversationId = getSavedConversationId();
  var conversationStatus = "active";
  var isOpen = false;
  var isSending = false;
  var pollTimer = null;
  var messages = [];
  var config = {
    brandName: "Risho Support",
    welcomeMessage: "Hi! How can we help you today?",
    accentColor: "#2563EB",
    enabled: true,
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  var host = document.createElement("div");
  host.id = "risho-support-widget-root";
  document.body.appendChild(host);
  var shadow = host.attachShadow({ mode: "open" });

  function renderStyles(accent) {
    return (
      "<style>" +
      ":host{all:initial;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}" +
      ".rw-btn{position:fixed;bottom:20px;right:20px;z-index:2147483000;width:52px;height:52px;border-radius:9999px;border:none;background:" +
      accent +
      ";color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(15,23,42,.22);transition:transform .15s ease;}" +
      ".rw-btn:hover{transform:scale(1.05);}" +
      ".rw-box{position:fixed;bottom:84px;right:20px;z-index:2147483000;width:360px;max-width:calc(100vw - 24px);height:510px;max-height:calc(100vh - 110px);background:#fff;border:1px solid #E5E7EB;border-radius:14px;box-shadow:0 16px 40px rgba(15,23,42,.18);display:none;flex-direction:column;overflow:hidden;}" +
      ".rw-box.open{display:flex;}" +
      ".rw-head{background:" +
      accent +
      ";color:#fff;padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:8px;}" +
      ".rw-title{font-size:14px;font-weight:600;margin:0;line-height:1.2;}" +
      ".rw-sub{font-size:11px;opacity:.88;margin-top:2px;}" +
      ".rw-head-actions{display:flex;align-items:center;gap:6px;}" +
      ".rw-chip{background:rgba(255,255,255,.18);border:none;color:#fff;font-size:11px;font-weight:500;padding:4px 8px;border-radius:6px;cursor:pointer;}" +
      ".rw-chip:hover{background:rgba(255,255,255,.28);}" +
      ".rw-msgs{flex:1;overflow-y:auto;padding:14px;background:#F8FAFC;display:flex;flex-direction:column;gap:10px;}" +
      ".rw-msg{max-width:82%;padding:9px 12px;border-radius:10px;font-size:13px;line-height:1.45;word-wrap:break-word;white-space:pre-wrap;}" +
      ".rw-msg.user{align-self:flex-end;background:" +
      accent +
      ";color:#fff;border-bottom-right-radius:3px;}" +
      ".rw-msg.assistant,.rw-msg.agent{align-self:flex-start;background:#fff;color:#111827;border:1px solid #E5E7EB;border-bottom-left-radius:3px;}" +
      ".rw-sender{font-size:10px;font-weight:600;color:#047857;margin-bottom:3px;text-transform:uppercase;letter-spacing:.03em;}" +
      ".rw-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #E5E7EB;background:#fff;}" +
      ".rw-input{flex:1;border:1px solid #D1D5DB;border-radius:8px;padding:8px 10px;font-size:13px;outline:none;font-family:inherit;color:#111827;}" +
      ".rw-input:focus{border-color:" +
      accent +
      ";}" +
      ".rw-send{border:none;background:" +
      accent +
      ";color:#fff;border-radius:8px;padding:0 14px;font-size:13px;font-weight:500;cursor:pointer;}" +
      ".rw-send:disabled{opacity:.55;cursor:not-allowed;}" +
      "</style>"
    );
  }

  function render() {
    var statusLabel =
      conversationStatus === "agent_assigned"
        ? "Connected to human agent"
        : conversationStatus === "escalated"
          ? "Waiting for support agent..."
          : "AI Support Assistant";

    var msgHtml =
      messages.length === 0
        ? '<div class="rw-msg assistant">' + escapeHtml(config.welcomeMessage) + "</div>"
        : messages
            .map(function (m) {
              var cls = m.role === "user" ? "user" : m.role === "agent" ? "agent" : "assistant";
              var sender =
                m.role === "agent"
                  ? '<div class="rw-sender">' +
                    escapeHtml(m.senderName || "Support Agent") +
                    "</div>"
                  : "";
              return '<div class="rw-msg ' + cls + '">' + sender + escapeHtml(m.content) + "</div>";
            })
            .join("");

    var showHumanBtn =
      conversationId &&
      conversationStatus !== "escalated" &&
      conversationStatus !== "agent_assigned" &&
      conversationStatus !== "closed";

    shadow.innerHTML =
      renderStyles(config.accentColor || "#2563EB") +
      '<button class="rw-btn" id="rw-toggle" aria-label="Open support chat">' +
      (isOpen
        ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>'
        : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>') +
      "</button>" +
      '<div class="rw-box ' +
      (isOpen ? "open" : "") +
      '" id="rw-box">' +
      '<div class="rw-head">' +
      '<div><div class="rw-title">' +
      escapeHtml(config.brandName) +
      '</div><div class="rw-sub">' +
      escapeHtml(statusLabel) +
      "</div></div>" +
      '<div class="rw-head-actions">' +
      (showHumanBtn ? '<button class="rw-chip" id="rw-human">Human</button>' : "") +
      (conversationId ? '<button class="rw-chip" id="rw-reset">New</button>' : "") +
      '<button class="rw-chip" id="rw-close">✕</button>' +
      "</div></div>" +
      '<div class="rw-msgs" id="rw-msgs">' +
      msgHtml +
      "</div>" +
      '<form class="rw-form" id="rw-form">' +
      '<input class="rw-input" id="rw-input" type="text" placeholder="Type your message..." ' +
      (isSending ? "disabled" : "") +
      " />" +
      '<button class="rw-send" type="submit" ' +
      (isSending ? "disabled" : "") +
      ">" +
      (isSending ? "..." : "Send") +
      "</button></form></div>";

    var toggleBtn = shadow.getElementById("rw-toggle");
    var closeBtn = shadow.getElementById("rw-close");
    var humanBtn = shadow.getElementById("rw-human");
    var resetBtn = shadow.getElementById("rw-reset");
    var form = shadow.getElementById("rw-form");
    var msgsEl = shadow.getElementById("rw-msgs");

    if (msgsEl) msgsEl.scrollTop = msgsEl.scrollHeight;

    if (toggleBtn) {
      toggleBtn.onclick = function () {
        isOpen = !isOpen;
        render();
        if (isOpen && conversationId) fetchConversation();
        managePolling();
      };
    }
    if (closeBtn) {
      closeBtn.onclick = function () {
        isOpen = false;
        render();
        managePolling();
      };
    }
    if (humanBtn) {
      humanBtn.onclick = function () {
        requestHandoff();
      };
    }
    if (resetBtn) {
      resetBtn.onclick = function () {
        conversationId = "";
        conversationStatus = "active";
        messages = [];
        saveConversationId("");
        managePolling();
        render();
      };
    }
    if (form) {
      form.onsubmit = function (e) {
        e.preventDefault();
        var input = shadow.getElementById("rw-input");
        var text = input ? input.value.trim() : "";
        if (!text || isSending) return;
        sendMessage(text);
      };
    }
  }

  function fetchConversation() {
    if (!conversationId) return;
    fetch(
      API_URL +
        "/widget/conversations/" +
        encodeURIComponent(conversationId) +
        "?key=" +
        encodeURIComponent(PUBLIC_KEY) +
        "&visitorId=" +
        encodeURIComponent(visitorId)
    )
      .then(function (r) {
        return r.json();
      })
      .then(function (json) {
        if (json && json.success && json.data) {
          conversationStatus = json.data.conversation.status || "active";
          messages = json.data.messages || [];
          render();
          managePolling();
        }
      })
      .catch(function () {});
  }

  function sendMessage(text) {
    isSending = true;
    messages.push({ role: "user", content: text });
    render();

    fetch(API_URL + "/widget/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: PUBLIC_KEY,
        visitorId: visitorId,
        conversationId: conversationId || undefined,
        message: text,
      }),
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (json) {
        isSending = false;
        if (!json || !json.success) {
          messages.push({
            role: "assistant",
            content: (json && json.error && json.error.message) || "Unable to send message.",
          });
          render();
          return;
        }
        var data = json.data;
        if (data.conversationId) {
          conversationId = data.conversationId;
          saveConversationId(conversationId);
        }
        if (data.status) conversationStatus = data.status;
        if (data.assistantMessage) {
          messages.push(data.assistantMessage);
        }
        render();
        managePolling();
      })
      .catch(function () {
        isSending = false;
        messages.push({ role: "assistant", content: "Network error. Please try again." });
        render();
      });
  }

  function requestHandoff() {
    if (!conversationId) return;
    fetch(API_URL + "/widget/conversations/" + encodeURIComponent(conversationId) + "/handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        key: PUBLIC_KEY,
        visitorId: visitorId,
      }),
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (json) {
        if (json && json.success && json.data) {
          conversationStatus = "escalated";
          if (json.data.noticeMessage) {
            messages.push(json.data.noticeMessage);
          }
          render();
          managePolling();
        }
      })
      .catch(function () {});
  }

  function managePolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
    if (
      isOpen &&
      conversationId &&
      (conversationStatus === "escalated" || conversationStatus === "agent_assigned")
    ) {
      pollTimer = setInterval(fetchConversation, 4000);
    }
  }

  fetch(API_URL + "/widget/config?key=" + encodeURIComponent(PUBLIC_KEY))
    .then(function (r) {
      return r.json();
    })
    .then(function (json) {
      if (!json || !json.success || !json.data || json.data.enabled === false) {
        return;
      }
      config = Object.assign({}, config, json.data);
      render();
      if (conversationId) fetchConversation();
    })
    .catch(function () {});
})();
