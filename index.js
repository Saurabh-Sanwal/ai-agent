import { GoogleGenAI, Type } from "@google/genai";
import readlineSync from "readline-sync";

// ======================
// 🌟 AI SETUP
// ======================
const ai = new GoogleGenAI({
  apiKey: "AIzaSyDSjg6D_cxCT--2aho72Y6tFTRsioUlh8Q",
});

// 🧠 MEMORY
const History = [];

// ======================
// 🔌 TOOL FUNCTIONS
// ======================

// ➕ Sum
async function sumTool({ a, b }) {
  return a + b;
}

// 🔢 Prime
async function primeTool({ number }) {
  if (number < 2) return false;
  for (let i = 2; i <= Math.sqrt(number); i++) {
    if (number % i === 0) return false;
  }
  return true;
}

// 🌦️ Weather
const weatherApiKey = "39883bfa00b097224ef8af7380776d60";
const weatherApiUrl =
  "https://api.openweathermap.org/data/2.5/weather?units=metric&q=";

async function weatherTool({ city }) {
  const res = await fetch(`${weatherApiUrl}${city}&appid=${weatherApiKey}`);
  const data = await res.json();

  return {
    city,
    temperature: data.main.temp,
    description: data.weather[0].description,
  };
}

// ======================
// 🔧 TOOL MAP
// ======================
const availableTools = {
  sum_numbers: sumTool,
  check_prime: primeTool,
  get_weather: weatherTool,
};

// ======================
// 📝 TOOL DECLARATIONS
// ======================

const sumDeclaration = {
  name: "sum_numbers",
  description: "Find sum of two numbers",
  parameters: {
    type: Type.OBJECT,
    properties: {
      a: { type: Type.NUMBER },
      b: { type: Type.NUMBER },
    },
    required: ["a", "b"],
  },
};

const primeDeclaration = {
  name: "check_prime",
  description: "Check if a number is prime",
  parameters: {
    type: Type.OBJECT,
    properties: {
      number: { type: Type.NUMBER },
    },
    required: ["number"],
  },
};

const weatherDeclaration = {
  name: "get_weather",
  description: "Get current weather of a city",
  parameters: {
    type: Type.OBJECT,
    properties: {
      city: { type: Type.STRING },
    },
    required: ["city"],
  },
};

// ======================
// 🤖 AI AGENT
// ======================
async function aiAgent(userProblem) {
  History.push({
    role: "user",
    parts: [{ text: userProblem }],
  });

  while (true) {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", // ✅ CORRECT MODEL
      contents: History,
      config: {
        systemInstruction: `
You are an AI Agent.
You have 3 tools:
1) Sum of two numbers
2) Prime check
3) Weather

Use tools ONLY when required.
For normal questions, reply directly.
        `,
        tools: [
          {
            functionDeclarations: [
              sumDeclaration,
              primeDeclaration,
              weatherDeclaration,
            ],
          },
        ],
      },
    });

    // 🔧 TOOL CALL
    if (response.functionCalls && response.functionCalls.length > 0) {
      const { name, args } = response.functionCalls[0];
      console.log(response.functionCalls[0]);

      const result = await availableTools[name](args);

      // Model action
      History.push({
        role: "model",
        parts: [{ functionCall: response.functionCalls[0] }],
      });

      // Tool result
      History.push({
        role: "user",
        parts: [
          {
            functionResponse: {
              name,
              response: { result },
            },
          },
        ],
      });
    }
    // 💬 FINAL ANSWER
    else {
      History.push({
        role: "model",
        parts: [{ text: response.text }],
      });

      console.log(response.text);
      break;
    }
  }
}

// ======================
// 🚀 MAIN LOOP
// ======================
async function main() {
  const userProblem = readlineSync.question("Ask me anything--> ");
  await aiAgent(userProblem);
  main();
}

main();
