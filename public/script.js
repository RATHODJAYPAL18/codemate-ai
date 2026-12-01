
// ================================
// 1. Select DOM Elements
// ================================

const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");

const chatContainer = document.getElementById("chatContainer");
const chatMessages = document.getElementById("chatMessages");
const welcomeScreen = document.getElementById("welcomeScreen");

const newChatBtn = document.getElementById("newChatBtn");
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const historyList = document.getElementById("historyList");

const suggestionCards =
    document.querySelectorAll(".suggestion-card");


// ================================
// 2. Application State
// ================================


let STORAGE_KEY = "";

const MAX_CHATS = 50;
const MAX_MESSAGES = 100;

let chats = [];
let currentChatId = null;
let isLoading = false;


// ================================
// 3. Load Saved Chats
// ================================

function loadChats() {

    try {

        const savedChats = localStorage.getItem(STORAGE_KEY);

        const parsedChats = savedChats
            ? JSON.parse(savedChats)
            : [];

        chats = Array.isArray(parsedChats)
            ? parsedChats.filter(chat =>
                chat &&
                typeof chat.id === "string" &&
                typeof chat.title === "string" &&
                Array.isArray(chat.messages)
            )
            : [];

    } catch (error) {

        console.error("Unable to load chat history.");

        chats = [];

    }

}


// ================================
// 4. Save Chats
// ================================

function saveChats() {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(chats)
        );

    } catch (error) {

        console.error("Unable to save chat history.");

        alert(
            "Chat history could not be saved. Browser storage may be full or unavailable."
        );

    }

}


// ================================
// 5. Get Current Chat
// ================================

function getCurrentChat() {

    return chats.find(
        chat => chat.id === currentChatId
    );

}


// ================================
// 6. Create New Conversation
// ================================

function createChat(firstMessage) {

    const newChat = {

        id: crypto.randomUUID(),

        title: firstMessage.length > 35
            ? firstMessage.slice(0, 35) + "..."
            : firstMessage,

        messages: [],

        createdAt: Date.now(),

        updatedAt: Date.now()

    };

    chats.unshift(newChat);

    // Limit locally saved conversations
    chats = chats.slice(0, MAX_CHATS);

    currentChatId = newChat.id;

    return newChat;

}


// ================================
// 7. Scroll to Latest Message
// ================================

function scrollToBottom() {

    chatContainer.scrollTop =
        chatContainer.scrollHeight;

}


// ================================
// 8. Display Chat Message
// ================================

function addMessage(message, type) {

    const messageDiv = document.createElement("div");

    messageDiv.classList.add("message", type);

    const contentDiv = document.createElement("div");

    contentDiv.classList.add("message-content");

    // Format AI responses using Markdown
    if (
        type === "bot" &&
        window.marked &&
        window.DOMPurify
    ) {

        const rawHTML = marked.parse(message);

        const safeHTML = DOMPurify.sanitize(rawHTML, {
            ALLOWED_TAGS: [
                "p", "br", "strong", "em", "del",
                "h1", "h2", "h3", "h4", "h5", "h6",
                "ul", "ol", "li", "pre", "code",
                "blockquote", "table", "thead",
                "tbody", "tr", "th", "td", "hr"
            ],
            ALLOWED_ATTR: ["class", "start"]
        });

        contentDiv.innerHTML = safeHTML;

        // Enhance generated code blocks
        contentDiv.querySelectorAll("pre code")
            .forEach((codeBlock) => {

                enhanceCodeBlock(codeBlock);

            });

    } else {

        // User messages and errors remain plain text
        contentDiv.textContent = message;

    }

    messageDiv.appendChild(contentDiv);

    chatMessages.appendChild(messageDiv);

    scrollToBottom();

    return messageDiv;

}

function enhanceCodeBlock(codeBlock) {

    const pre = codeBlock.parentElement;

    const originalCode = codeBlock.textContent;

    const languageClass = [...codeBlock.classList]
        .find(className =>
            className.startsWith("language-")
        );

    const language = languageClass
        ? languageClass.replace("language-", "")
        : "Code";

    // Apply syntax highlighting
    if (window.hljs) {

        codeBlock.textContent = originalCode;

        hljs.highlightElement(codeBlock);

    }

    // Create code container
    const wrapper = document.createElement("div");

    wrapper.classList.add("code-wrapper");

    // Create code header
    const header = document.createElement("div");

    header.classList.add("code-header");

    // Display language name
    const languageLabel = document.createElement("span");

    languageLabel.classList.add("code-language");

    languageLabel.textContent = language;

    // Create copy button
    const copyButton = document.createElement("button");

    copyButton.type = "button";

    copyButton.classList.add("copy-code-btn");

    copyButton.textContent = "Copy code";

    copyButton.addEventListener("click", async () => {

        try {

            await navigator.clipboard.writeText(
                originalCode
            );

            copyButton.textContent = "Copied!";

            copyButton.classList.add("copied");

            setTimeout(() => {

                copyButton.textContent = "Copy code";

                copyButton.classList.remove("copied");

            }, 2000);

        } catch (error) {

            copyButton.textContent = "Copy failed";

            setTimeout(() => {

                copyButton.textContent = "Copy code";

            }, 2000);

        }

    });

    header.appendChild(languageLabel);

    header.appendChild(copyButton);

    // Wrap the existing code block
    pre.replaceWith(wrapper);

    wrapper.appendChild(header);

    wrapper.appendChild(pre);

}




// ================================
// 9. Render Chat History Sidebar
// ================================

function renderHistory() {

    historyList.replaceChildren();

    if (chats.length === 0) {

        const emptyText = document.createElement("p");

        emptyText.textContent = "No recent chats";

        historyList.appendChild(emptyText);

        return;

    }

    // Most recently updated chats first
    const sortedChats = [...chats].sort(
        (a, b) => b.updatedAt - a.updatedAt
    );

    sortedChats.forEach((chat) => {

        const historyItem = document.createElement("div");

        historyItem.classList.add("history-item");

        if (chat.id === currentChatId) {

            historyItem.classList.add("active");

        }

        // Chat title button
        const titleBtn = document.createElement("button");

        titleBtn.classList.add("history-title");

        titleBtn.textContent = chat.title;

        titleBtn.title = chat.title;

        titleBtn.disabled = isLoading;

        titleBtn.addEventListener("click", () => {

            openChat(chat.id);

        });

        // Delete chat button
        const deleteBtn = document.createElement("button");

        deleteBtn.classList.add("delete-chat-btn");

        deleteBtn.textContent = "×";

        deleteBtn.title = "Delete conversation";

        deleteBtn.setAttribute(
            "aria-label",
            "Delete " + chat.title
        );

        deleteBtn.disabled = isLoading;

        deleteBtn.addEventListener("click", () => {

            deleteChat(chat.id);

        });

        historyItem.appendChild(titleBtn);

        historyItem.appendChild(deleteBtn);

        historyList.appendChild(historyItem);

    });

}


// ================================
// 10. Open Previous Conversation
// ================================

function openChat(chatId) {

    if (isLoading) {
        return;
    }

    const chat = chats.find(
        item => item.id === chatId
    );

    if (!chat) {
        return;
    }

    currentChatId = chat.id;

    chatMessages.replaceChildren();

    welcomeScreen.style.display = "none";

    chat.messages.forEach((message) => {

        const type = message.role === "user"
            ? "user"
            : "bot";

        addMessage(message.content, type);

    });

    userInput.value = "";

    userInput.style.height = "auto";

    renderHistory();

    scrollToBottom();

    if (window.innerWidth <= 768) {

        sidebar.classList.remove("active");

    }

    userInput.focus();

}


// ================================
// 11. Delete Conversation
// ================================

function deleteChat(chatId) {

    if (isLoading) {
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this conversation?"
    );

    if (!confirmed) {
        return;
    }

    chats = chats.filter(
        chat => chat.id !== chatId
    );

    saveChats();

    if (currentChatId === chatId) {

        startNewChat();

    } else {

        renderHistory();

    }

}


// ================================
// 12. Start New Chat
// ================================

function startNewChat() {

    if (isLoading) {
        return;
    }

    currentChatId = null;

    chatMessages.replaceChildren();

    welcomeScreen.style.display = "flex";

    userInput.value = "";

    userInput.style.height = "auto";

    chatContainer.scrollTop = 0;

    renderHistory();

    if (window.innerWidth <= 768) {

        sidebar.classList.remove("active");

    }

    userInput.focus();

}


// ================================
// 13. Loading State
// ================================

function setLoading(status) {

    isLoading = status;

    sendBtn.disabled = status;

    newChatBtn.disabled = status;

    sendBtn.textContent = status ? "..." : "↑";

    renderHistory();

    if (!status) {

        userInput.focus();

    }

}


// ================================
// 14. Send Message to Backend
// ================================

async function sendMessage(message) {

    if (isLoading || !STORAGE_KEY) {
        return;
    }

    message = message.trim();

    // Input validation
    if (!message) {
        return;
    }

    if (message.length > 4000) {

        alert("Please enter a shorter question.");

        return;

    }

    // Get or create conversation
    let chat = getCurrentChat();

    if (!chat) {

        chat = createChat(message);

    }

    // Capture recent history before adding
    // the current user question
    const previousHistory = chat.messages
        .slice(-6)
        .map(item => ({

            role: item.role,

            content: item.role === "user"
                ? item.content.slice(0, 4000)
                : item.content.slice(0, 12000)

        }));

    welcomeScreen.style.display = "none";

    // Display user question
    addMessage(message, "user");

    userInput.value = "";

    userInput.style.height = "auto";

    setLoading(true);

const loadingMessage = addMessage(
    "CodeMate is thinking...",
    "bot"
);

loadingMessage.classList.add("loading-message");

    // Request timeout
    const controller = new AbortController();

    const timeout = setTimeout(() => {

        controller.abort();

    }, 120000);

    try {

        // Send question with conversation history
        const response = await fetch("/chat", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                message: message,

                history: previousHistory

            }),

            signal: controller.signal

        });
if (response.status === 401) {

    STORAGE_KEY = "";
    chats = [];
    currentChatId = null;

    window.location.replace("/login.html");

    return;
}

const data = await response.json();

        if (!response.ok) {

            throw new Error(
                data.error || "Request failed."
            );

        }

        if (
            typeof data.reply !== "string" ||
            !data.reply.trim()
        ) {

            throw new Error("No response received.");

        }

        const reply = data.reply;

        loadingMessage.remove();

        addMessage(reply, "bot");

        // Save complete question-answer exchange
        chat.messages.push({

            role: "user",

            content: message

        });

        chat.messages.push({

            role: "model",

            content: reply

        });

        // Limit saved messages
        chat.messages = chat.messages.slice(-MAX_MESSAGES);

        chat.updatedAt = Date.now();

        saveChats();

        renderHistory();

    } catch (error) {

        loadingMessage.remove();

        if (error.name === "AbortError") {

            addMessage(
                "The request took too long. Please try again.",
                "error"
            );

        } else {

            addMessage(
                error.message ||
                "Something went wrong. Please try again.",
                "error"
            );

        }

        // Restore failed question for retry
        userInput.value = message;

        userInput.style.height = "auto";

        userInput.style.height =
            Math.min(userInput.scrollHeight, 150) + "px";

        // Remove an empty failed conversation
        if (chat.messages.length === 0) {

            chats = chats.filter(
                item => item.id !== chat.id
            );

            currentChatId = null;

        }

    } finally {

        clearTimeout(timeout);

        setLoading(false);

    }

}


// ================================
// 15. Form Submission
// ================================

chatForm.addEventListener("submit", (event) => {

    event.preventDefault();

    sendMessage(userInput.value);

});


// ================================
// 16. Enter Key Submission
// ================================

userInput.addEventListener("keydown", (event) => {

    if (
        event.key === "Enter" &&
        !event.shiftKey &&
        !event.isComposing
    ) {

        event.preventDefault();

        chatForm.requestSubmit();

    }

});


// ================================
// 17. Auto Resize Textarea
// ================================

userInput.addEventListener("input", () => {

    userInput.style.height = "auto";

    userInput.style.height =
        Math.min(userInput.scrollHeight, 150) + "px";

});


// ================================
// 18. Suggestion Cards
// ================================

suggestionCards.forEach((card) => {

    card.addEventListener("click", () => {

        sendMessage(card.dataset.prompt);

    });

});


// ================================
// 19. New Chat Button
// ================================

newChatBtn.addEventListener("click", startNewChat);


// ================================
// 20. Sidebar Toggle
// ================================

menuBtn.addEventListener("click", () => {

    if (window.innerWidth <= 768) {

        sidebar.classList.toggle("active");

    } else {

        sidebar.classList.toggle("hidden");

    }

});


// ================================
// 21. Initialize Application
// ================================


// ================================
// Authentication Initialization
// ================================

async function initializeApplication() {

    try {

        const response = await fetch("/api/auth/me", {
            cache: "no-store"
        });

        if (!response.ok) {

            window.location.replace("/login.html");

            return;
        }

        const data = await response.json();

        const user = data.user;

        STORAGE_KEY = `codemate_chats_${user.id}`;

        document.getElementById("profileName")
            .textContent = user.name;

        document.getElementById("profileEmail")
            .textContent = user.email;

        document.getElementById("profileAvatar")
            .textContent = user.name.charAt(0).toUpperCase();

        loadChats();

        renderHistory();

        console.log("CodeMate AI initialized.");

        console.log("Authentication enabled.");

        console.log("Conversation memory enabled.");

        userInput.focus();

    } catch (error) {

        window.location.replace("/login.html");

    }
}

// Logout functionality

document.getElementById("logoutBtn")
    .addEventListener("click", async () => {

        if (isLoading) {

            alert("Please complete the current request first.");

            return;
        }

        try {

            const response = await fetch("/api/auth/logout", {
                method: "POST"
            });

            if (!response.ok) {
                throw new Error("Logout failed.");
            }

            STORAGE_KEY = "";

            chats = [];

            currentChatId = null;

            chatMessages.replaceChildren();

            window.location.replace("/login.html");

        } catch (error) {

            alert("Unable to logout. Please try again.");

        }
    });

// Start application

initializeApplication();
