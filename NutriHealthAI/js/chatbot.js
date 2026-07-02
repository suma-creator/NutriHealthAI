document.addEventListener("DOMContentLoaded", async () => {
  const user = await requireAuth();
  if (!user) return;

  renderShell("chatbot.html");
  let profile = await loadUserChip(user) || {};
  profile = loadCachedProfile(profile);
  hidePageLoader();

  const chatForm = qs("#chatForm");
  const chatInput = qs("#chatInput");
  const chatWindow = qs("#chatWindow");

  appendMessage(`Hey ${profile?.name?.split(" ")[0] || "there"}! I’m your smart assistant. Ask me anything — from food and workouts to general questions — and I’ll use your profile to answer when it helps.`);

  const directOpenAIConfigured =
    typeof AI_API_KEY === "string" &&
    AI_API_KEY.trim().length > 0;

  const aiAvailable = Boolean(supabaseClient?.functions) || directOpenAIConfigured;

  if (!aiAvailable) {
    appendMessage(
      "AI chat isn’t configured yet. Please set up the Supabase chat function or add your OpenAI API key in config.js.",
      "bot"
    );
  } else if (supabaseClient?.functions) {
    appendMessage(
      "AI chat is configured and ready. I’ll answer your questions using the backend AI service, or direct OpenAI if needed.",
      "bot"
    );
  } else {
    appendMessage(
      "Direct OpenAI is configured and ready. I’ll answer your questions directly from OpenAI.",
      "bot"
    );
  }

  function appendMessage(text, type = "bot") {
    const message = document.createElement("div");
    message.className = type === "bot" ? "chat-bubble bot" : "chat-bubble user";
    message.textContent = text;
    chatWindow.appendChild(message);
    chatWindow.scrollTop = chatWindow.scrollHeight;
  }

  function cacheProfile(profileData) {
    try {
      localStorage.setItem("nh_profile", JSON.stringify(profileData));
    } catch (error) {
      console.warn("Profile cache failed", error);
    }
  }

  function loadCachedProfile(profileData = {}) {
    if (profileData && Object.keys(profileData).length > 0) {
      cacheProfile(profileData);
      return profileData;
    }

    try {
      const stored = localStorage.getItem("nh_profile");
      if (stored) return JSON.parse(stored);
    } catch (error) {
      console.warn("Failed reading cached profile", error);
    }

    return profileData;
  }

  function buildProfileContext(profile) {
    if (!profile || Object.keys(profile).length === 0) return "No saved profile details.";
    const lines = [];
    if (profile.name) lines.push(`Name: ${profile.name}`);
    if (profile.age) lines.push(`Age: ${profile.age}`);
    if (profile.gender) lines.push(`Gender: ${profile.gender}`);
    if (profile.height) lines.push(`Height: ${profile.height} cm`);
    if (profile.weight) lines.push(`Weight: ${profile.weight} kg`);
    return lines.join("; ");
  }

  async function askAiDirect(question, profile) {
    const endpoint =
      typeof AI_API_URL === "string" && AI_API_URL.trim().length > 0
        ? AI_API_URL
        : "https://api.openai.com/v1/chat/completions";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: `You are NutriHealth AI, a friendly assistant inside a health & nutrition app. Answer all questions clearly and helpfully. Use profile details when they are relevant.`,
            },
            {
              role: "user",
              content: question,
            },
          ],
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        console.error("Direct OpenAI API error:", data);
        return null;
      }

      return data?.choices?.[0]?.message?.content?.trim() || null;
    } catch (err) {
      console.error("Direct OpenAI request failed:", err);
      return null;
    }
  }

  async function askAi(question, profile) {
    const profileContext = buildProfileContext(profile);

    if (supabaseClient?.functions) {
      try {
        const { data, error } = await supabaseClient.functions.invoke(
          "chat",
          {
            body: {
              question,
              profile: profileContext,
            },
          }
        );

        if (!error && data?.ok && data?.reply) {
          return data.reply;
        }

        console.warn("AI service did not return a usable reply:", data, error);
      } catch (err) {
        console.error("Supabase function invocation error:", err);
      }
    }

    if (directOpenAIConfigured) {
      return await askAiDirect(question, profileContext);
    }

    return null;
  }

  function localFallbackResponse(question, profile) {
    const lower = question.toLowerCase();
    const profileIntro = formatProfileDetails(profile);

    if (lower.includes("who am i") || lower.includes("my name")) {
      return `You are ${profile?.name || "a NutriHealth user"}. ${profileIntro}I’m here to help with whatever you want to ask.`;
    }

    if (lower.includes("age")) {
      return profile?.age
        ? `You are ${profile.age} years old. That’s a great age to build strong habits and stay consistent.`
        : "I don’t have your age saved yet. Save your profile data and I can personalize my answers.";
    }

    if (lower.includes("height") || lower.includes("weight") || lower.includes("bmi")) {
      if (profile?.height && profile?.weight) {
        const bmi = Number((profile.weight / ((profile.height / 100) ** 2)).toFixed(1));
        const category = bmi < 18.5 ? "underweight" : bmi < 25 ? "normal weight" : bmi < 30 ? "overweight" : "obese";
        return `${profileIntro}Your height is ${profile.height} cm and your weight is ${profile.weight} kg. That gives you an approximate BMI of ${bmi}, which is considered ${category}.`;
      }
      return "I don’t have enough profile info to calculate your BMI. Save height and weight in Profile.";
    }

    if (lower.includes("sleep") || lower.includes("rest")) {
      return `Aim for 7–9 hours of sleep each night. Keep a consistent routine, avoid screens before bed, and relax with a calm activity.`;
    }

    if (lower.includes("hydrate") || lower.includes("water")) {
      return `Staying hydrated supports your energy, digestion, and recovery. Sip water regularly throughout the day instead of waiting until you feel thirsty.`;
    }

    if (lower.includes("workout") || lower.includes("exercise")) {
      return `A balanced routine mixes strength, mobility, and cardio. Tell me your goal and I’ll suggest a style that fits your schedule.`;
    }

    if (lower.includes("salad") || lower.includes("lose weight") || lower.includes("weight loss")) {
      return `For a weight-loss-friendly salad, use lots of leafy greens, colorful vegetables, and a lean protein like grilled chicken or chickpeas. Keep the dressing light: lemon juice, a little olive oil, salt, pepper, and herbs. Avoid heavy cheese, croutons, and creamy sauces, and add fiber-rich ingredients like cucumber, tomatoes, bell pepper, and a few nuts or seeds for crunch.`;
    }

    if (lower.includes("recipe") || lower.includes("meal") || lower.includes("eat")) {
      return `Tell me what type of meal you want: quick breakfast, muscle-building dinner, low-carb lunch, or healthy snack. I’ll give you a tasty idea.`;
    }

    return `I’m here to help with your health, nutrition, fitness, sleep, hydration, and wellness questions. If the AI service is unavailable, I’ll still give you general guidance and practical suggestions wherever I can.`;
  }

  function formatProfileDetails(profile) {
    if (!profile) return "";
    const details = [];
    if (profile.age) details.push(`${profile.age} years old`);
    if (profile.gender) details.push(profile.gender);
    if (profile.height) details.push(`${profile.height} cm tall`);
    if (profile.weight) details.push(`${profile.weight} kg`);
    return details.length ? `I see you are ${details.join(", ")}. ` : "";
  }

  async function generateResponse(question, profile) {
    if (aiAvailable) {
      const aiAnswer = await askAi(question, profile);
      if (aiAnswer) return aiAnswer;
    }
    return localFallbackResponse(question, profile);
  }

  function sendChatQuestion(question) {
    if (!question) return;
    appendMessage(question, "user");
    chatInput.value = "";
    appendMessage("Thinking...", "bot");

    generateResponse(question, profile).then((response) => {
      const typingMessage = chatWindow.querySelector(".chat-bubble.bot:last-child");
      if (typingMessage) typingMessage.remove();
      appendMessage(response, "bot");
    });
  }

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    sendChatQuestion(chatInput.value.trim());
  });

  qsa(".quick-question").forEach((btn) => {
    btn.addEventListener("click", () => sendChatQuestion(btn.textContent.trim()));
  });
});
