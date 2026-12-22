/**
 * Zyricon Chatbot Web Application - Core Controller
 * Frontend connected to Python FastAPI backend.
 *
 * Backend endpoint:
 * POST http://127.0.0.1:8000/chat
 */

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL = "http://127.0.0.1:8000";

// Change this later when you add login/authentication.
// For now, the chatbot creates/uses a local demo user ID.
let backendUserId = localStorage.getItem("zyricon_backend_user_id") || null;


// ==========================================
// STATE MANAGEMENT & LOCAL STORAGE KEYS
// ==========================================

const STORAGE_KEYS = {
    CHATS: 'zyricon_chats',
    CURRENT_CHAT_ID: 'zyricon_current_chat_id',
    REMINDERS: 'zyricon_reminders',
    FAVORITES: 'zyricon_favorites',
    PLAN: 'zyricon_subscription_plan',
    SETTINGS: 'zyricon_settings'
};

let chats = JSON.parse(localStorage.getItem(STORAGE_KEYS.CHATS)) || [];

let currentChatId =
    localStorage.getItem(STORAGE_KEYS.CURRENT_CHAT_ID) || null;

let reminders =
    JSON.parse(localStorage.getItem(STORAGE_KEYS.REMINDERS)) || [];

let favorites =
    JSON.parse(localStorage.getItem(STORAGE_KEYS.FAVORITES)) || [];

let activePlan =
    localStorage.getItem(STORAGE_KEYS.PLAN) || 'Free';

let settings =
    JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)) || {
        theme: 'dark-premium',
        speed: 1250,
        shortcuts: true
    };


// Graph details
let currentGraphPoints = [];


// ==========================================
// DOM ELEMENT SELECTIONS
// ==========================================

const appContainer =
    document.getElementById('appContainer');

const sidebarLeft =
    document.getElementById('sidebarLeft');

const sidebarRight =
    document.getElementById('sidebarRight');

const rightSidebarContent =
    document.getElementById('rightSidebarContent');

const sidebarToggleLeft =
    document.getElementById('sidebarToggleLeft');

const btnToggleRight =
    document.getElementById('btnToggleRight');

const btnNewChat =
    document.getElementById('btnNewChat');

const chatsList =
    document.getElementById('chatsList');

const pinnedChatsList =
    document.getElementById('pinnedChatsList');

const currentPlanLabel =
    document.getElementById('currentPlanLabel');

const btnUpgradeSidebar =
    document.getElementById('btnUpgradeSidebar');

const chatViewport =
    document.getElementById('chatViewport');

const welcomeState =
    document.getElementById('welcomeState');

const chatThread =
    document.getElementById('chatThread');

const quickQuestionsContainer =
    document.getElementById('quickQuestionsContainer');

const chatInput =
    document.getElementById('chatInput');

const btnSend =
    document.getElementById('btnSend');

const btnAttach =
    document.getElementById('btnAttach');

const btnInputSettings =
    document.getElementById('btnInputSettings');

const btnInputOptions =
    document.getElementById('btnInputOptions');

const btnConfig =
    document.getElementById('btnConfig');

const btnExport =
    document.getElementById('btnExport');

const btnTopSignIn =
    document.getElementById('btnTopSignIn');

const btnTopLogin =
    document.getElementById('btnTopLogin');


// Right sidebar widgets

const reminderList =
    document.getElementById('reminderList');

const favoritesList =
    document.getElementById('favoritesList');

const graphQualityScore =
    document.getElementById('graphQualityScore');

const graphTokens =
    document.getElementById('graphTokens');

const graphSvg =
    document.getElementById('graphSvg');


// Modals

const modalSettings =
    document.getElementById('modalSettings');

const modalProfile =
    document.getElementById('modalProfile');

const modalRename =
    document.getElementById('modalRename');

const renameInput =
    document.getElementById('renameInput');

const btnSaveRename =
    document.getElementById('btnSaveRename');

const renameModalTitle =
    document.getElementById('renameModalTitle');


// Temp rename reference

let renameTarget = {
    type: '',
    id: null
};


// ==========================================
// PYTHON BACKEND API FUNCTIONS
// ==========================================


/**
 * Creates a demo user in the SQL database.
 *
 * Later you can replace this with your
 * login/signup system.
 */
async function initializeBackendUser() {

    if (backendUserId) {
        return backendUserId;
    }

    try {

        const username =
            localStorage.getItem("zyricon_user_email") ||
            "guest_user";

        const response = await fetch(
            `${API_BASE_URL}/users`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    username: username,
                    subscription_plan: activePlan
                })
            }
        );

        if (!response.ok) {
            throw new Error(
                "Could not create backend user"
            );
        }

        const data =
            await response.json();

        backendUserId = data.id;

        localStorage.setItem(
            "zyricon_backend_user_id",
            backendUserId
        );

        console.log(
            "Backend user connected:",
            backendUserId
        );

        return backendUserId;

    } catch (error) {

        console.warn(
            "Backend user initialization failed:",
            error
        );

        return null;
    }
}


/**
 * Sends the user's message to Python backend.
 */
async function getBackendResponse(message) {

    try {

        await initializeBackendUser();

        const response = await fetch(
            `${API_BASE_URL}/chat`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    message: message,

                    user_id: backendUserId
                        ? Number(backendUserId)
                        : null
                })
            }
        );


        if (!response.ok) {

            throw new Error(
                `Backend error: ${response.status}`
            );

        }


        const data =
            await response.json();


        if (!data.response) {

            throw new Error(
                "Backend returned an invalid response"
            );

        }


        return data.response;

    } catch (error) {

        console.warn(
            "Python backend unavailable. Using local chatbot fallback.",
            error
        );

        return null;
    }
}


/**
 * Updates the subscription plan
 * in the Python + SQL backend.
 */
async function updateSubscriptionBackend(planName) {

    if (!backendUserId) {
        await initializeBackendUser();
    }

    if (!backendUserId) {
        console.warn(
            "No backend user ID available."
        );

        return;
    }

    try {

        const response = await fetch(
            `${API_BASE_URL}/users/${backendUserId}/subscription?plan=${encodeURIComponent(planName)}`,
            {
                method: "PUT"
            }
        );

        if (!response.ok) {

            throw new Error(
                "Subscription update failed"
            );

        }

        console.log(
            "Subscription updated in SQL database"
        );

    } catch (error) {

        console.warn(
            "Could not update subscription in backend:",
            error
        );

    }
}


// ==========================================
// LOCAL CHATBOT FALLBACK
// Used only if Python backend is offline
// ==========================================

function getBotResponse(userMsg) {

    const text =
        userMsg.toLowerCase().trim();


    if (
        text.includes("what can you do") ||
        text.includes("capabilities")
    ) {

        return "I am Zyricon, your premium AI Chatbot helper! I can explain programming languages, help with coding, save reminders, manage chat history, and answer your questions.";

    }

    else if (
        text.includes("tell me a joke") ||
        text.includes("joke")
    ) {

        return "Why do programmers wear glasses? Because they can't C#! 😂";

    }

    else if (
        text.includes("explain html") ||
        text.includes("what is html")
    ) {

        return "HTML stands for HyperText Markup Language. It provides the basic structure of web pages.";

    }

    else if (
        text.includes("explain css") ||
        text.includes("what is css")
    ) {

        return "CSS controls the styling, layout, colors, typography, and responsive design of a web page.";

    }

    else if (
        text.includes("explain javascript") ||
        text.includes("what is javascript")
    ) {

        return "JavaScript is a programming language used to create interactive and dynamic behavior in websites.";

    }

    else if (
        text.includes("python")
    ) {

        return "Python is a powerful and beginner-friendly programming language commonly used for backend development, AI, automation, and data science.";

    }

    else if (
        text.includes("database")
    ) {

        return "A database stores and organizes data so applications can create, read, update, and delete information efficiently.";

    }

    else if (
        text.includes("what is sql") ||
        text.includes("sql")
    ) {

        return "SQL stands for Structured Query Language. It is used to create, read, update, and delete data in relational databases.";

    }

    else if (
        text.includes("hello") ||
        text.includes("hi") ||
        text.startsWith("hey")
    ) {

        return "Hello! I am Zyricon. How can I help you today?";

    }

    else if (
        text.includes("how are you")
    ) {

        return "I'm functioning perfectly and ready to help you!";

    }

    else {

        return "The Python backend is currently unavailable, so I am using the local chatbot fallback. Please start the FastAPI server to use the backend.";
    }
}


// ==========================================
// QUESTION ANALYSIS GRAPH
// ==========================================

function analyzeQuestion(input, responseText) {

    const tokens =
        Math.ceil(input.length / 4.0) +
        Math.ceil(responseText.length / 4.0);


    let quality = 30;


    if (input.length > 25) {
        quality += 15;
    }

    if (input.length > 50) {
        quality += 15;
    }

    if (/\?/.test(input)) {
        quality += 10;
    }

    if (
        /(how|why|what|explain|code|describe)/i
        .test(input)
    ) {
        quality += 15;
    }

    if (
        input.trim()
            .split(' ')
            .length > 8
    ) {
        quality += 15;
    }


    quality =
        Math.min(100, quality);


    currentGraphPoints.push({
        quality,
        tokens
    });


    graphQualityScore.textContent =
        `${quality}%`;

    graphTokens.textContent =
        tokens;


    renderGraph();
}


function renderGraph() {

    if (
        currentGraphPoints.length === 0
    ) {

        graphSvg.innerHTML = `
            <line
                x1="10"
                y1="50"
                x2="90"
                y2="50"
                stroke="rgba(255,255,255,0.2)"
                stroke-width="1">
            </line>

            <text
                x="50"
                y="30"
                fill="rgba(255,255,255,0.3)"
                font-size="6"
                text-anchor="middle">

                No queries tracked yet

            </text>
        `;

        return;
    }


    const maxPoints = 8;

    const pointsToRender =
        currentGraphPoints.slice(
            -maxPoints
        );


    const step =
        80 /
        Math.max(
            1,
            pointsToRender.length - 1
        );


    let polylinePoints = "";

    let barsHtml = "";


    pointsToRender.forEach(
        (pt, idx) => {

            const x =
                10 + (idx * step);


            const y =
                45 -
                (
                    pt.quality *
                    35 /
                    100
                );


            polylinePoints +=
                `${x},${y} `;


            const tokenHeight =
                Math.min(
                    30,
                    pt.tokens *
                    30 /
                    150
                );


            barsHtml += `

                <rect
                    x="${x - 2}"
                    y="${50 - tokenHeight}"
                    width="4"
                    height="${tokenHeight}"
                    fill="rgba(67, 97, 238, 0.25)"
                    rx="1">
                </rect>

            `;


            barsHtml += `

                <circle
                    cx="${x}"
                    cy="${y}"
                    r="2"
                    fill="#9D4EDD">
                </circle>

            `;

        }
    );


    graphSvg.innerHTML = `

        <line
            x1="10"
            y1="50"
            x2="90"
            y2="50"
            stroke="rgba(255,255,255,0.2)"
            stroke-width="1">
        </line>


        ${barsHtml}


        <polyline
            fill="none"
            stroke="#C77DFF"
            stroke-width="1.5"
            points="${polylinePoints.trim()}">
        </polyline>

    `;
}


// ==========================================
// STORAGE HELPERS
// ==========================================

function saveToStorage() {

    localStorage.setItem(
        STORAGE_KEYS.CHATS,
        JSON.stringify(chats)
    );


    localStorage.setItem(
        STORAGE_KEYS.CURRENT_CHAT_ID,
        currentChatId
    );


    localStorage.setItem(
        STORAGE_KEYS.REMINDERS,
        JSON.stringify(reminders)
    );


    localStorage.setItem(
        STORAGE_KEYS.FAVORITES,
        JSON.stringify(favorites)
    );

}


function updatePlanDetails() {

    currentPlanLabel.textContent =
        `${activePlan} Plan`;


    if (
        activePlan === 'Pro'
    ) {

        currentPlanLabel.style.color =
            '#7B2CBF';

        btnUpgradeSidebar.style.display =
            'none';

    }

    else if (
        activePlan === 'Business'
    ) {

        currentPlanLabel.style.color =
            '#F77F00';

        btnUpgradeSidebar.style.display =
            'none';

    }

    else {

        currentPlanLabel.style.color =
            '#9D4EDD';

        btnUpgradeSidebar.style.display =
            'block';

    }

}


// ==========================================
// CHAT HISTORY
// ==========================================

function renderChatHistory() {

    chatsList.innerHTML = '';

    pinnedChatsList.innerHTML = '';


    const sortedChats =
        [...chats].sort(
            (a, b) => {

                if (
                    a.pinned &&
                    !b.pinned
                ) {
                    return -1;
                }

                if (
                    !a.pinned &&
                    b.pinned
                ) {
                    return 1;
                }

                return b.created - a.created;

            }
        );


    sortedChats.forEach(
        chat => {

            const li =
                document.createElement('li');


            li.className =
                `nav-item ${
                    chat.id === currentChatId
                        ? 'active'
                        : ''
                }`;


            li.setAttribute(
                'data-chat-id',
                chat.id
            );


            const title =
                chat.title ||
                "Empty Chat";


            li.innerHTML = `

                <div class="chat-history-item">

                    <div
                        class="chat-history-title-wrap"
                        onclick="loadChat('${chat.id}')">

                        <svg
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            stroke="currentColor"
                            stroke-width="2"
                            fill="none">

                            <path
                                d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z">
                            </path>

                        </svg>

                        <span>
                            ${title}
                        </span>

                    </div>


                    <div class="chat-actions-menu">

                        <button
                            class="btn-chat-action"
                            onclick="togglePinChat('${chat.id}')">

                            📌

                        </button>


                        <button
                            class="btn-chat-action"
                            onclick="toggleFavoriteChat('${chat.id}')">

                            ⭐

                        </button>


                        <button
                            class="btn-chat-action"
                            onclick="promptRename('chat', '${chat.id}', '${title}')">

                            ✏️

                        </button>


                        <button
                            class="btn-chat-action"
                            onclick="deleteChat('${chat.id}')">

                            🗑️

                        </button>

                    </div>

                </div>

            `;


            if (
                chat.pinned
            ) {

                pinnedChatsList.appendChild(
                    li
                );

            }

            else {

                chatsList.appendChild(
                    li
                );

            }

        }
    );

}


// ==========================================
// CHAT LIFECYCLE
// ==========================================

function startNewChat() {

    const newId =
        'chat_' +
        Date.now();


    const newChatObj = {

        id: newId,

        title: '',

        messages: [],

        pinned: false,

        created: Date.now()

    };


    chats.push(
        newChatObj
    );


    currentChatId =
        newId;


    currentGraphPoints = [];


    graphQualityScore.textContent =
        '0';

    graphTokens.textContent =
        '0';


    renderGraph();


    saveToStorage();

    renderChatHistory();

    loadChat(
        newId
    );

}


function loadChat(chatId) {

    currentChatId =
        chatId;


    localStorage.setItem(
        STORAGE_KEYS.CURRENT_CHAT_ID,
        currentChatId
    );


    const chat =
        chats.find(
            c => c.id === chatId
        );


    if (!chat) {
        return;
    }


    document
        .querySelectorAll(
            '#chatsList .nav-item, #pinnedChatsList .nav-item'
        )
        .forEach(
            item => {

                item.classList.remove(
                    'active'
                );


                if (
                    item.getAttribute(
                        'data-chat-id'
                    ) === chatId
                ) {

                    item.classList.add(
                        'active'
                    );

                }

            }
        );


    chatThread.innerHTML =
        '';


    if (
        chat.messages.length === 0
    ) {

        welcomeState.style.display =
            'flex';

    }

    else {

        welcomeState.style.display =
            'none';


        chat.messages.forEach(
            msg => {

                appendMessageUI(
                    msg.sender,
                    msg.text,
                    msg.time
                );

            }
        );

    }


    chatViewport.scrollTop =
        chatViewport.scrollHeight;

}


function deleteChat(chatId) {

    chats =
        chats.filter(
            c => c.id !== chatId
        );


    favorites =
        favorites.filter(
            fId => fId !== chatId
        );


    if (
        currentChatId === chatId
    ) {

        currentChatId =
            chats.length > 0
                ? chats[0].id
                : null;

    }


    saveToStorage();

    renderChatHistory();

    renderFavoritesWidget();


    if (
        currentChatId
    ) {

        loadChat(
            currentChatId
        );

    }

    else {

        startNewChat();

    }

}


function togglePinChat(chatId) {

    const chat =
        chats.find(
            c => c.id === chatId
        );


    if (chat) {

        chat.pinned =
            !chat.pinned;


        saveToStorage();

        renderChatHistory();

    }

}


// ==========================================
// FAVORITES
// ==========================================

function isFavorite(chatId) {

    return favorites.includes(
        chatId
    );

}


function toggleFavoriteChat(chatId) {

    if (
        favorites.includes(chatId)
    ) {

        favorites =
            favorites.filter(
                f => f !== chatId
            );

    }

    else {

        favorites.push(
            chatId
        );

    }


    saveToStorage();

    renderChatHistory();

    renderFavoritesWidget();

}


function renderFavoritesWidget() {

    favoritesList.innerHTML =
        '';


    const favoriteChats =
        chats.filter(
            c =>
                favorites.includes(
                    c.id
                )
        );


    if (
        favoriteChats.length === 0
    ) {

        favoritesList.innerHTML =
            '<li class="empty-list-placeholder">No favorites added</li>';

        return;

    }


    favoriteChats.forEach(
        chat => {

            const li =
                document.createElement('li');


            li.className =
                'list-item-widget';


            li.innerHTML = `

                <span
                    class="widget-item-title"
                    onclick="loadChat('${chat.id}')">

                    ${chat.title || 'Empty Chat'}

                </span>

                <div class="widget-item-actions">

                    <button
                        class="btn-chat-action"
                        onclick="toggleFavoriteChat('${chat.id}')">

                        ⭐

                    </button>

                </div>

            `;


            favoritesList.appendChild(
                li
            );

        }
    );

}


// ==========================================
// REMINDERS
// ==========================================

function checkForReminderTrigger(
    userInput,
    chat
) {

    if (
        userInput
            .toLowerCase()
            .includes(
                "remind me"
            )
    ) {

        const logsText =
            chat.messages
                .map(
                    m =>
                        `${m.sender.toUpperCase()}: ${m.text}`
                )
                .join(
                    "\n"
                );


        const title =
            chat.title ||
            "Remind Me Alert";


        const exists =
            reminders.find(
                r =>
                    r.chatId ===
                    chat.id
            );


        if (
            exists
        ) {

            exists.content =
                logsText;

        }

        else {

            reminders.push({

                id:
                    'reminder_' +
                    Date.now(),

                chatId:
                    chat.id,

                title:
                    title,

                content:
                    logsText

            });

        }


        saveToStorage();

        renderRemindersWidget();

    }

}


function renderRemindersWidget() {

    reminderList.innerHTML =
        '';


    if (
        reminders.length === 0
    ) {

        reminderList.innerHTML =
            '<li class="empty-list-placeholder">No reminders active</li>';

        return;

    }


    reminders.forEach(
        rem => {

            const li =
                document.createElement(
                    'li'
                );


            li.className =
                'list-item-widget';


            li.innerHTML = `

                <span
                    class="widget-item-title"
                    onclick="viewReminderLog('${rem.id}')">

                    ${rem.title}

                </span>


                <div class="widget-item-actions">

                    <button
                        class="btn-chat-action"
                        onclick="promptRename('reminder', '${rem.id}', '${rem.title}')">

                        ✏️

                    </button>


                    <button
                        class="btn-chat-action"
                        onclick="deleteReminder('${rem.id}')">

                        🗑️

                    </button>

                </div>

            `;


            reminderList.appendChild(
                li
            );

        }
    );

}


function deleteReminder(id) {

    reminders =
        reminders.filter(
            r => r.id !== id
        );


    saveToStorage();

    renderRemindersWidget();

}


function viewReminderLog(id) {

    const rem =
        reminders.find(
            r => r.id === id
        );


    if (
        rem
    ) {

        alert(
            `=== Reminder Logs: ${rem.title} ===\n\n${rem.content}`
        );

    }

}


// ==========================================
// RENAME SYSTEM
// ==========================================

function promptRename(
    type,
    id,
    currentVal
) {

    renameTarget = {
        type,
        id
    };


    renameInput.value =
        currentVal;


    if (
        type === 'chat'
    ) {

        renameModalTitle.textContent =
            "Rename Conversation";

    }

    else {

        renameModalTitle.textContent =
            "Rename Reminder Item";

    }


    toggleModal(
        'modalRename',
        true
    );

}


btnSaveRename.addEventListener(
    'click',
    () => {

        const newVal =
            renameInput.value.trim();


        if (!newVal) {
            return;
        }


        if (
            renameTarget.type === 'chat'
        ) {

            const chat =
                chats.find(
                    c =>
                        c.id ===
                        renameTarget.id
                );


            if (chat) {

                chat.title =
                    newVal;

            }

        }

        else if (
            renameTarget.type ===
            'reminder'
        ) {

            const rem =
                reminders.find(
                    r =>
                        r.id ===
                        renameTarget.id
                );


            if (rem) {

                rem.title =
                    newVal;

            }

        }


        saveToStorage();

        renderChatHistory();

        renderFavoritesWidget();

        renderRemindersWidget();

        toggleModal(
            'modalRename',
            false
        );

    }
);


// ==========================================
// MESSAGE UI
// ==========================================

function appendMessageUI(
    sender,
    text,
    timestamp
) {

    const msg =
        document.createElement(
            'div'
        );


    msg.className =
        `msg-bubble ${sender}`;


    const formattedTime =
        timestamp ||
        new Date()
            .toLocaleTimeString(
                [],
                {
                    hour: '2-digit',
                    minute: '2-digit'
                }
            );


    const isAi =
        sender === 'ai';


    const copyButton =
        isAi
            ? `
                <button
                    class="btn-copy-msg"
                    onclick="copyMessageText(this)">

                    <span>
                        Copy
                    </span>

                </button>
            `
            : '';


    // textContent is used after DOM creation
    // to avoid inserting user messages as raw HTML.
    const avatar =
        isAi
            ? 'Z'
            : 'U';


    msg.innerHTML = `

        <div class="msg-avatar">
            ${avatar}
        </div>


        <div class="msg-content-wrapper">

            <div class="msg-bubble-card"></div>


            <div class="msg-meta-row">

                <span class="msg-timestamp">

                    ${formattedTime}

                </span>

                ${copyButton}

            </div>

        </div>

    `;


    msg
        .querySelector(
            '.msg-bubble-card'
        )
        .textContent =
            text;


    chatThread.appendChild(
        msg
    );


    chatViewport.scrollTop =
        chatViewport.scrollHeight;

}


// ==========================================
// MAIN MESSAGE FUNCTION
// CONNECTS TO PYTHON BACKEND
// ==========================================

async function handleSendMessage() {

    const val =
        chatInput.value.trim();


    if (!val) {
        return;
    }


    welcomeState.style.display =
        'none';


    const currentChat =
        chats.find(
            c =>
                c.id ===
                currentChatId
        );


    if (!currentChat) {
        return;
    }


    if (
        currentChat.messages.length === 0
    ) {

        currentChat.title =
            val.substring(
                0,
                24
            ) +
            (
                val.length > 24
                    ? "..."
                    : ""
            );

    }


    const timestamp =
        new Date()
            .toLocaleTimeString(
                [],
                {
                    hour: '2-digit',
                    minute: '2-digit'
                }
            );


    const userMsg = {

        sender: 'user',

        text: val,

        time: timestamp

    };


    currentChat.messages.push(
        userMsg
    );


    appendMessageUI(
        'user',
        val,
        timestamp
    );


    chatInput.value =
        '';


    btnSend.disabled =
        true;


    chatInput.rows =
        1;


    // Save user message immediately
    saveToStorage();

    renderChatHistory();


    // ======================================
    // TYPING INDICATOR
    // ======================================

    const typingBubble =
        document.createElement(
            'div'
        );


    typingBubble.className =
        'msg-bubble ai';


    typingBubble.id =
        'tempTypingBubble';


    typingBubble.innerHTML = `

        <div class="msg-avatar">
            Z
        </div>

        <div class="msg-content-wrapper">

            <div class="msg-bubble-card">

                <div class="typing-loader">

                    <span class="typing-dot"></span>

                    <span class="typing-dot"></span>

                    <span class="typing-dot"></span>

                </div>

            </div>

        </div>

    `;


    chatThread.appendChild(
        typingBubble
    );


    chatViewport.scrollTop =
        chatViewport.scrollHeight;


    // ======================================
    // SEND MESSAGE TO PYTHON BACKEND
    // ======================================

    let responseText;


    try {

        // Small visual delay based on your
        // existing settings.
        await new Promise(
            resolve =>
                setTimeout(
                    resolve,
                    Math.min(
                        settings.speed,
                        800
                    )
                )
        );


        responseText =
            await getBackendResponse(
                val
            );


        // If backend fails,
        // use original local chatbot.
        if (
            !responseText
        ) {

            responseText =
                getBotResponse(
                    val
                );

        }

    }

    catch (
        error
    ) {

        console.error(
            "Chat error:",
            error
        );


        responseText =
            getBotResponse(
                val
            );

    }


    // Remove typing bubble

    const tBubble =
        document.getElementById(
            'tempTypingBubble'
        );


    if (
        tBubble
    ) {

        tBubble.remove();

    }


    // ======================================
    // ADD AI RESPONSE
    // ======================================

    const aiTime =
        new Date()
            .toLocaleTimeString(
                [],
                {
                    hour: '2-digit',
                    minute: '2-digit'
                }
            );


    const aiMsg = {

        sender: 'ai',

        text: responseText,

        time: aiTime

    };


    currentChat.messages.push(
        aiMsg
    );


    appendMessageUI(
        'ai',
        responseText,
        aiTime
    );


    // Graph + reminder logic

    analyzeQuestion(
        val,
        responseText
    );


    checkForReminderTrigger(
        val,
        currentChat
    );


    saveToStorage();

    renderChatHistory();

}


// ==========================================
// COPY MESSAGE
// ==========================================

function copyMessageText(
    btnEl
) {

    const textEl =
        btnEl
            .closest(
                '.msg-content-wrapper'
            )
            .querySelector(
                '.msg-bubble-card'
            );


    navigator.clipboard.writeText(
        textEl.textContent.trim()
    );


    const label =
        btnEl.querySelector(
            'span'
        );


    label.textContent =
        "Copied!";


    setTimeout(
        () => {

            label.textContent =
                "Copy";

        },
        1500
    );

}


// ==========================================
// QUICK QUESTIONS
// ==========================================

function triggerQuickQuestion(
    questionText
) {

    chatInput.value =
        questionText;


    btnSend.disabled =
        false;


    handleSendMessage();

}


// ==========================================
// NAVIGATION
// ==========================================

function toggleLeftSidebar() {

    const isClosed =
        appContainer.classList.toggle(
            'sidebar-left-closed'
        );


    sidebarToggleLeft.title =
        isClosed
            ? "Open Sidebar"
            : "Close Sidebar";

}


function toggleRightSidebar() {

    const isOpen =
        appContainer.classList.toggle(
            'sidebar-right-open'
        );


    appContainer.classList.toggle(
        'sidebar-right-closed'
    );


    const svgPath =
        btnToggleRight.querySelector(
            'svg'
        );


    if (
        isOpen
    ) {

        svgPath.innerHTML = `

            <line
                x1="5"
                y1="12"
                x2="19"
                y2="12">
            </line>

            <polyline
                points="12 5 19 12 12 19">
            </polyline>

        `;

    }

    else {

        svgPath.innerHTML = `

            <line
                x1="19"
                y1="12"
                x2="5"
                y2="12">
            </line>

            <polyline
                points="12 19 5 12 12 5">
            </polyline>

        `;

    }

}


function toggleModal(
    modalId,
    show
) {

    const modal =
        document.getElementById(
            modalId
        );


    if (
        modal
    ) {

        if (
            show
        ) {

            modal.classList.add(
                'active'
            );

        }

        else {

            modal.classList.remove(
                'active'
            );

        }

    }

}


function goToSubscription() {

    window.location.href =
        'subscription.html';

}


function goToLogin() {

    window.location.href =
        'login.html';

}


// ==========================================
// EVENT LISTENERS
// ==========================================

function initEventListeners() {

    sidebarToggleLeft?.addEventListener(
        'click',
        toggleLeftSidebar
    );


    btnToggleRight?.addEventListener(
        'click',
        toggleRightSidebar
    );


    btnNewChat?.addEventListener(
        'click',
        startNewChat
    );


    btnTopSignIn?.addEventListener(
        'click',
        goToLogin
    );


    btnTopLogin?.addEventListener(
        'click',
        goToLogin
    );


    btnUpgradeSidebar?.addEventListener(
        'click',
        goToSubscription
    );


    btnConfig?.addEventListener(
        'click',
        () =>
            toggleModal(
                'modalSettings',
                true
            )
    );


    btnExport?.addEventListener(
        'click',
        () => {

            const currentChat =
                chats.find(
                    c =>
                        c.id ===
                        currentChatId
                );


            if (
                !currentChat ||
                currentChat.messages.length === 0
            ) {

                alert(
                    "No message log to export!"
                );

                return;

            }


            const textLog =
                currentChat.messages
                    .map(
                        m =>
                            `[${m.time}] ${m.sender.toUpperCase()}: ${m.text}`
                    )
                    .join(
                        "\n"
                    );


            const blob =
                new Blob(
                    [textLog],
                    {
                        type:
                            'text/plain'
                    }
                );


            const a =
                document.createElement(
                    'a'
                );


            a.href =
                URL.createObjectURL(
                    blob
                );


            a.download =
                `${currentChat.title || 'chat'}_export.txt`;


            a.click();

        }
    );


    document
        .getElementById(
            'navSettings'
        )
        ?.addEventListener(
            'click',
            () =>
                toggleModal(
                    'modalSettings',
                    true
                )
        );


    document
        .getElementById(
            'navProfile'
        )
        ?.addEventListener(
            'click',
            () => {

                const loggedEmail =
                    localStorage.getItem(
                        'zyricon_user_email'
                    );


                document
                    .getElementById(
                        'profileEmailVal'
                    )
                    .textContent =
                        loggedEmail ||
                        'Not Signed In (Guest Account)';


                document
                    .getElementById(
                        'profilePlanBadge'
                    )
                    .textContent =
                        `${activePlan} Tier`;


                toggleModal(
                    'modalProfile',
                    true
                );

            }
        );


    chatInput?.addEventListener(
        'input',
        () => {

            const val =
                chatInput.value.trim();


            btnSend.disabled =
                (
                    val.length === 0
                );


            chatInput.rows =
                1;


            const lineCount =
                Math.floor(
                    chatInput.scrollHeight /
                    22
                );


            chatInput.rows =
                Math.min(
                    8,
                    lineCount
                );

        }
    );


    chatInput?.addEventListener(
        'keydown',
        e => {

            if (
                e.key === 'Enter'
            ) {

                if (
                    !e.shiftKey
                ) {

                    e.preventDefault();

                    handleSendMessage();

                }

            }

        }
    );


    btnSend?.addEventListener(
        'click',
        handleSendMessage
    );


    document
        .querySelectorAll(
            '.btn-quick-question'
        )
        .forEach(
            btn => {

                btn.addEventListener(
                    'click',
                    () => {

                        triggerQuickQuestion(
                            btn.getAttribute(
                                'data-question'
                            )
                        );

                    }
                );

            }
        );


    document
        .querySelectorAll(
            '.modal-close-btn, #btnCancelRename, #btnCancelRename2'
        )
        .forEach(
            btn => {

                btn.addEventListener(
                    'click',
                    () => {

                        toggleModal(
                            'modalSettings',
                            false
                        );


                        toggleModal(
                            'modalProfile',
                            false
                        );


                        toggleModal(
                            'modalRename',
                            false
                        );

                    }
                );

            }
        );


    window.addEventListener(
        'keydown',
        e => {

            if (
                settings.shortcuts &&
                e.ctrlKey &&
                e.key.toLowerCase() === 'b'
            ) {

                e.preventDefault();

                toggleLeftSidebar();

            }

        }
    );


    const themeSelect =
        document.getElementById(
            'themeSelect'
        );


    if (
        themeSelect
    ) {

        themeSelect.value =
            settings.theme;


        themeSelect.addEventListener(
            'change',
            () => {

                settings.theme =
                    themeSelect.value;


                localStorage.setItem(
                    STORAGE_KEYS.SETTINGS,
                    JSON.stringify(
                        settings
                    )
                );


                applyThemeStyles();

            }
        );

    }


    const speedSlider =
        document.getElementById(
            'speedSlider'
        );


    const speedSliderVal =
        document.getElementById(
            'speedSliderVal'
        );


    if (
        speedSlider
    ) {

        speedSlider.value =
            settings.speed;


        speedSliderVal.textContent =
            `${settings.speed}ms`;


        speedSlider.addEventListener(
            'input',
            () => {

                settings.speed =
                    parseInt(
                        speedSlider.value
                    );


                speedSliderVal.textContent =
                    `${settings.speed}ms`;


                localStorage.setItem(
                    STORAGE_KEYS.SETTINGS,
                    JSON.stringify(
                        settings
                    )
                );

            }
        );

    }


    const shortcutToggle =
        document.getElementById(
            'shortcutToggle'
        );


    if (
        shortcutToggle
    ) {

        shortcutToggle.checked =
            settings.shortcuts;


        shortcutToggle.addEventListener(
            'change',
            () => {

                settings.shortcuts =
                    shortcutToggle.checked;


                localStorage.setItem(
                    STORAGE_KEYS.SETTINGS,
                    JSON.stringify(
                        settings
                    )
                );

            }
        );

    }

}


// ==========================================
// THEME
// ==========================================

function applyThemeStyles() {

    if (
        settings.theme ===
        'pure-mono'
    ) {

        document.documentElement
            .style.setProperty(
                '--accent-purple',
                '#FFFFFF'
            );


        document.documentElement
            .style.setProperty(
                '--accent-purple-glow',
                'rgba(255,255,255,0.1)'
            );


        document.documentElement
            .style.setProperty(
                '--gradient-purple',
                'linear-gradient(135deg, #FFF 0%, #A0A0A0 100%)'
            );

    }

    else {

        document.documentElement
            .style.setProperty(
                '--accent-purple',
                '#9D4EDD'
            );


        document.documentElement
            .style.setProperty(
                '--accent-purple-glow',
                'rgba(157, 78, 221, 0.4)'
            );


        document.documentElement
            .style.setProperty(
                '--gradient-purple',
                'linear-gradient(135deg, #C77DFF 0%, #7B2CBF 100%)'
            );

    }

}


// ==========================================
// INITIALIZATION
// ==========================================

async function init() {

    applyThemeStyles();

    updatePlanDetails();

    initEventListeners();


    // Try connecting to Python backend.
    // The UI still works if the backend is offline.
    await initializeBackendUser();


    if (
        chats.length === 0
    ) {

        startNewChat();

    }

    else {

        if (
            !currentChatId
        ) {

            currentChatId =
                chats[0].id;

        }


        renderChatHistory();

        loadChat(
            currentChatId
        );

    }


    renderFavoritesWidget();

    renderRemindersWidget();

}


// Launch application

window.addEventListener(
    'DOMContentLoaded',
    init
);