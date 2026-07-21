const API_BASE_URL = 'http://127.0.0.1:8000';

document.addEventListener('DOMContentLoaded', () => {
    initTabNavigation();
    initChatModule();
    initSymptomModule();
    initPreventiveModule();
    loadHealthInsights();
    checkBackendHealth();
});

function initTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');

            tabButtons.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const activeContent = document.getElementById(targetTab);
            if (activeContent) activeContent.classList.add('active');

            if (targetTab === 'tab-hub') loadHealthInsights();
        });
    });
}

async function checkBackendHealth() {
    const statusText = document.getElementById('backend-status');
    try {
        const response = await fetch(`${API_BASE_URL}/`);
        if (response.ok) {
            const data = await response.json();
            statusText.textContent = data.ai_engine || 'GenAI Engine Active';
        }
    } catch (e) {
        statusText.textContent = 'Standalone AI Mode';
    }
}

function initChatModule() {
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    const chipBtns = document.querySelectorAll('.chip-btn');

    chipBtns.forEach(chip => {
        chip.addEventListener('click', () => {
            const promptText = chip.getAttribute('data-prompt');
            if (promptText) {
                chatInput.value = promptText;
                submitChatMessage(promptText);
            }
        });
    });

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (text) submitChatMessage(text);
    });

    async function submitChatMessage(userText) {
        appendMessage('user', userText);
        chatInput.value = '';

        const typingElement = appendTypingIndicator();

        try {
            const response = await fetch(`${API_BASE_URL}/api/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: userText })
            });

            typingElement.remove();
            if (response.ok) {
                const data = await response.json();
                appendMessage('ai', data.reply);
            } else {
                appendMessage('ai', getSimulatedChatResponse(userText));
            }
        } catch (error) {
            typingElement.remove();
            appendMessage('ai', getSimulatedChatResponse(userText));
        }
    }

    function appendMessage(sender, text) {
        const msgDiv = document.createElement('div');
        msgDiv.className = `message message-${sender}`;
        const isUser = sender === 'user';
        const avatarIcon = isUser ? '👤' : '🤖';
        const senderName = isUser ? 'You' : 'AuraHealth AI Assistant';
        const disclaimer = isUser ? '' : '<div class="message-disclaimer-tag">ℹ️ Educational AI Guidance - Not medical advice</div>';

        msgDiv.innerHTML = `
            <div class="avatar">${avatarIcon}</div>
            <div class="message-bubble">
                <div class="message-sender">${senderName}</div>
                <div class="message-text markdown-content">${formatMarkdown(text)}</div>
                ${disclaimer}
            </div>
        `;
        chatMessages.appendChild(msgDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function appendTypingIndicator() {
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message message-ai';
        typingDiv.innerHTML = `
            <div class="avatar">🤖</div>
            <div class="message-bubble">
                <div class="message-sender">AuraHealth AI Assistant</div>
                <div class="message-text"><em>AI is thinking...</em></div>
            </div>
        `;
        chatMessages.appendChild(typingDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        return typingDiv;
    }
}

function initSymptomModule() {
    const symptomForm = document.getElementById('symptom-form');
    const symptomInput = document.getElementById('symptom-input');
    const durationSelect = document.getElementById('symptom-duration');
    const severitySelect = document.getElementById('symptom-severity');
    const ageGroupSelect = document.getElementById('age-group');
    const spinner = document.getElementById('symptom-spinner');
    const resultsContainer = document.getElementById('symptom-results');
    const resultsOutput = document.getElementById('symptom-output');

    symptomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const symptoms = symptomInput.value.trim();
        if (!symptoms) return;

        spinner.classList.remove('hidden');
        resultsContainer.classList.add('hidden');

        try {
            const response = await fetch(`${API_BASE_URL}/api/analyze-symptoms`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    symptoms: symptoms,
                    duration: durationSelect.value,
                    severity: severitySelect.value,
                    age_group: ageGroupSelect.value
                })
            });

            spinner.classList.add('hidden');
            if (response.ok) {
                const data = await response.json();
                resultsOutput.innerHTML = formatMarkdown(data.analysis);
            } else {
                resultsOutput.innerHTML = formatMarkdown(getSimulatedSymptomResponse(symptoms));
            }
            resultsContainer.classList.remove('hidden');
        } catch (err) {
            spinner.classList.add('hidden');
            resultsOutput.innerHTML = formatMarkdown(getSimulatedSymptomResponse(symptoms));
            resultsContainer.classList.remove('hidden');
        }
    });
}

function initPreventiveModule() {
    const preventiveForm = document.getElementById('preventive-form');
    const ageInput = document.getElementById('prev-age');
    const genderSelect = document.getElementById('prev-gender');
    const lifestyleSelect = document.getElementById('prev-lifestyle');
    const spinner = document.getElementById('plan-spinner');
    const resultsContainer = document.getElementById('preventive-results');
    const resultsOutput = document.getElementById('preventive-output');

    preventiveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const selectedFocus = Array.from(document.querySelectorAll('input[name="focus"]:checked')).map(cb => cb.value);

        spinner.classList.remove('hidden');
        resultsContainer.classList.add('hidden');

        try {
            const response = await fetch(`${API_BASE_URL}/api/preventive-plan`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    age: parseInt(ageInput.value, 10) || 28,
                    gender: genderSelect.value,
                    focus_areas: selectedFocus,
                    lifestyle: lifestyleSelect.value
                })
            });

            spinner.classList.add('hidden');
            if (response.ok) {
                const data = await response.json();
                resultsOutput.innerHTML = formatMarkdown(data.plan);
            } else {
                resultsOutput.innerHTML = formatMarkdown(getSimulatedPreventiveResponse(selectedFocus));
            }
            resultsContainer.classList.remove('hidden');
        } catch (err) {
            spinner.classList.add('hidden');
            resultsOutput.innerHTML = formatMarkdown(getSimulatedPreventiveResponse(selectedFocus));
            resultsContainer.classList.remove('hidden');
        }
    });
}

async function loadHealthInsights() {
    const grid = document.getElementById('insights-grid');
    if (!grid) return;
    try {
        const response = await fetch(`${API_BASE_URL}/api/health-insights`);
        if (response.ok) {
            const data = await response.json();
            grid.innerHTML = data.insights.map(item => `
                <div class="insight-card">
                    <div class="insight-top"><span>${item.icon}</span> <span class="insight-category">${item.category}</span></div>
                    <h3>${item.title}</h3>
                    <p>${item.content}</p>
                </div>
            `).join('');
        }
    } catch (e) {
        console.warn('Backend server offline, using static insights.');
    }
}

function formatMarkdown(text) {
    if (!text) return '';
    return text
        .replace(/### (.*?)\n/g, '<h3>$1</h3>')
        .replace(/#### (.*?)\n/g, '<h4>$1</h4>')
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/---/g, '<hr>')
        .replace(/- (.*?)\n/g, '<li>$1</li>')
        .replace(/\n\n/g, '<br><br>');
}

function getSimulatedChatResponse(query) {
    return `### 🩺 Educational Health Guidance: "${query}"\n\n` +
        `Thank you for asking about **${query}**.\n\n` +
        `#### 💡 Key Awareness Points:\n` +
        `- Body signals like headaches, fatigue, or discomfort often stem from stress, muscle tension, or fluid imbalances.\n` +
        `- Prioritize hydration (2L/day), quality sleep (7-8 hours), and gentle physical activity.\n\n` +
        `---\n⚠️ **IMPORTANT MEDICAL DISCLAIMER**: AuraHealth AI provides educational guidance only and does NOT replace professional medical advice.`;
}

function getSimulatedSymptomResponse(symptoms) {
    return `### 🩺 Symptom Explanation for: *"${symptoms}"*\n\n` +
        `#### 📊 Common Potential Factors:\n` +
        `1. **Physical Strain or Postural Stress**: Often linked to heavy lifting or poor posture.\n` +
        `2. **Dehydration or Electrolyte Loss**: Can amplify muscle tightness and headache onset.\n\n` +
        `🚨 **Seek Urgent Medical Care If**: You experience severe chest pain, breathlessness, high persistent fever, or loss of balance.`;
}

function getSimulatedPreventiveResponse(focus) {
    return `### 🛡️ Custom Preventive Care Plan\n\n` +
        `**Focus Areas**: ${focus.join(', ') || 'General Wellness'}\n\n` +
        `#### 🍏 Recommended Preventive Habits:\n` +
        `- **Cardio & Movement**: 30 minutes of daily brisk walking or exercise.\n` +
        `- **Sleep & Resilience**: 10 minutes of daily mindfulness and blue-light restriction before bedtime.`;
}