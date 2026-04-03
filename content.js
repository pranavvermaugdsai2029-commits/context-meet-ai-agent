// Global variables for extension state
let recentTranscript = [];
const MAX_CONTEXT_LINES = 20;
let isChatInjected = false;

/**
 * Robust Caption Observer for Google Meet
 * Uses multiple selectors and a fallback for dynamic/obfuscated DOM changes.
 */
function initializeTranscriptObserver() {
    console.log("🔍 [Meet AI] Starting transcript observer...");

    const captionSelectors = [
        'div[jsname="dsyhDe"]',        // Common caption container
        'div[data-captions-context]', // Familiar attribute
        '.a4cQT',                    // Known class name
        '[jscontroller="Mlhh6"]',    // Controller attribute
        '[aria-live="polite"]'       // Accessibility fallback
    ];

    const observer = new MutationObserver(mutationsList => {
        for (const mutation of mutationsList) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                mutation.addedNodes.forEach(node => {
                    if (node.nodeType === 1) { // Element node
                        const text = node.textContent.trim();
                        // Filter for meaningful caption content
                        if (text && text.length > 3 && !recentTranscript.includes(text)) {
                            // Check if it's likely a caption (contains speaker or multi-word)
                            if (/^.+:/.test(text) || text.split(" ").length > 2) {
                                recentTranscript.unshift(text);
                                if (recentTranscript.length > MAX_CONTEXT_LINES) {
                                    recentTranscript.pop();
                                }
                                console.log("🗣️ Captured:", text.substring(0, 50) + "...");
                            }
                        }
                    }
                });
            }
        }
    });

    // Try to find the most specific container first, otherwise watch the whole body
    let targetNode = null;
    for (const selector of captionSelectors) {
        targetNode = document.querySelector(selector);
        if (targetNode) break;
    }

    if (!targetNode) {
        console.warn("⚠️ No specific caption container found. Watching document body as fallback.");
        targetNode = document.body;
    }

    observer.observe(targetNode, { childList: true, subtree: true });
}

/**
 * UI Injection for the AI Assistant Chat Bubble
 */
function injectChatBubble() {
    if (isChatInjected || document.getElementById("ai-chatbox")) return;
    isChatInjected = true;

    const chatBox = document.createElement("div");
    chatBox.id = "ai-chatbox";
    chatBox.innerHTML = `
        <div class="chat-header">
            <div class="bot-info">
                <img src="${chrome.runtime.getURL("icons/bot.png")}" class="bot-icon" />
                <span>AI Assistant</span>
            </div>
            <button id="minimize-btn">−</button>
        </div>
        <div class="chat-body" id="chat-body">
            <div class="ai-msg">Hello! I'm your AI meeting assistant. Ask me anything about this call.</div>
        </div>
        <div class="chat-input-area">
            <input id="user-prompt" type="text" placeholder="Ask about meeting..." autocomplete="off" />
            <button id="send-btn">
                <img src="${chrome.runtime.getURL("icons/send.png")}" alt="Send" />
            </button>
        </div>
    `;
    document.body.appendChild(chatBox);

    const input = document.getElementById("user-prompt");
    const sendBtn = document.getElementById("send-btn");
    const chatBody = document.getElementById("chat-body");
    const minimizeBtn = document.getElementById("minimize-btn");

    // Minimize Toggle
    minimizeBtn.onclick = () => {
        chatBox.classList.toggle("minimized");
        minimizeBtn.textContent = chatBox.classList.contains("minimized") ? "+" : "−";
    };

    // Handle Communication with Webhook
    async function handleSend() {
        const prompt = input.value.trim();
        if (!prompt) return;

        // Add user message
        const userMsgDiv = document.createElement("div");
        userMsgDiv.className = "user-msg";
        userMsgDiv.textContent = prompt;
        chatBody.appendChild(userMsgDiv);
        
        input.value = "";
        
        // Add thinking animation
        const thinkingDiv = document.createElement("div");
        thinkingDiv.className = "ai-msg loading";
        thinkingDiv.innerHTML = '<span>.</span><span>.</span><span>.</span>';
        chatBody.appendChild(thinkingDiv);
        chatBody.scrollTop = chatBody.scrollHeight;

        try {
            const context = recentTranscript.join("\n");
            const res = await fetch("https://ruiqwee.app.n8n.cloud/webhook-test/19002974-0787-46ab-8cc0-d0e1ab6914fc", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ prompt, context_transcript: context })
            });

            if (!res.ok) throw new Error("Connection Error");

            const data = await res.json();
            thinkingDiv.remove();

            const aiMsgDiv = document.createElement("div");
            aiMsgDiv.className = "ai-msg";
            aiMsgDiv.textContent = data.response || "No response received.";
            chatBody.appendChild(aiMsgDiv);

        } catch (err) {
            console.error("Meet AI Error:", err);
            thinkingDiv.remove();
            const errorDiv = document.createElement("div");
            errorDiv.className = "ai-msg error";
            errorDiv.textContent = "Error connecting to AI. Please check your connection.";
            chatBody.appendChild(errorDiv);
        }
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    sendBtn.onclick = handleSend;
    input.onkeydown = (e) => { if (e.key === "Enter") handleSend(); };
}

/**
 * Entry Point: Wait for Google Meet page to load
 */
(function() {
    console.log("🚀 [Meet AI] Extension script loaded.");

    const mainObserver = new MutationObserver(() => {
        // Look for the meeting code or a common Meet element to confirm we are in a call
        if (document.querySelector("[data-meeting-code]") || document.querySelector(".P99Zp")) {
            console.log("✅ [Meet AI] Call detected. Initializing...");
            injectChatBubble();
            initializeTranscriptObserver();
            mainObserver.disconnect();
        }
    });

    mainObserver.observe(document.body, { childList: true, subtree: true });
})();