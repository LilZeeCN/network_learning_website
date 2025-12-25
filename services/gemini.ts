import { GoogleGenAI, Type } from "@google/genai";
import { MindMapNode } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const chatWithAI = async (
  context: string,
  userMessage: string,
  history: { role: 'user' | 'model'; text: string }[]
) => {
  const modelId = "gemini-3-flash-preview";
  
  const systemInstruction = `
    你是一位世界顶级的计算机网络教授，正在辅导学生。
    参考以下教材内容：
    ---
    ${context.substring(0, 5000)}...
    ---
    请用**简体中文**回答问题。
    回答要深入浅出，善于使用比喻。
    如果涉及专业术语，可以保留英文缩写（如 TCP, IP），但解释必须是中文。
  `;

  const recentHistory = history.slice(-10).map(msg => ({
    role: msg.role,
    parts: [{ text: msg.text }]
  }));

  const chat = ai.chats.create({
    model: modelId,
    config: { systemInstruction },
    history: recentHistory,
  });

  const response = await chat.sendMessage({ message: userMessage });
  return response.text;
};

export const generateComic = async (topic: string, details: string): Promise<string> => {
  const modelId = "gemini-2.5-flash-image";
  
  // Aggressive prompt for Simplified Chinese
  const prompt = `
    Draw a 4-panel educational comic strip explaining: "${topic}".
    Details to cover: ${details.substring(0, 300)}.
    
    VISUAL STYLE: Hand-drawn, clean whiteboard style, vibrant colors.
    
    CRITICAL LANGUAGE REQUIREMENT:
    1. The comic MUST contain speech bubbles or text boxes.
    2. ALL TEXT inside the image MUST be in **SIMPLIFIED CHINESE CHARACTERS (简体中文)**.
    3. ABSOLUTELY NO TRADITIONAL CHINESE. NO ENGLISH TEXT (except standard acronyms like TCP/IP).
    4. Example of valid text: "你好", "数据包", "路由器", "发送".
    5. If you cannot render Chinese text perfectly, use no text, just visuals. But prefer Simplified Chinese.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: {
      parts: [{ text: prompt }]
    },
  });

  for (const candidate of response.candidates || []) {
    for (const part of candidate.content.parts) {
      if (part.inlineData && part.inlineData.data) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }

  throw new Error("No image generated.");
};

export const generateMindMapData = async (chapterTitle: string, chapterContent: string): Promise<MindMapNode> => {
  const modelId = "gemini-3-flash-preview";

  const prompt = `
    Generate a hierarchical JSON structure for a Mind Map of: "${chapterTitle}".
    Content reference: ${chapterContent.substring(0, 2000)}...
    
    Output strictly adhering to schema:
    { "name": "Root", "children": [ { "name": "Child" } ] }
    
    RULES:
    1. All 'name' fields MUST be in **SIMPLIFIED CHINESE**.
    2. Structure should capture the key technical hierarchy.
    3. Depth: 3-4 levels.
  `;

  const response = await ai.models.generateContent({
    model: modelId,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
            name: { type: Type.STRING },
            children: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING },
                        children: { 
                            type: Type.ARRAY, 
                            items: { type: Type.OBJECT, properties: { name: {type: Type.STRING }}, required: ["name"] } 
                        }
                    },
                    required: ["name"]
                }
            }
        },
        required: ["name", "children"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("Empty response");
  
  try {
    return JSON.parse(text) as MindMapNode;
  } catch (e) {
    throw new Error("Failed to parse JSON");
  }
};
