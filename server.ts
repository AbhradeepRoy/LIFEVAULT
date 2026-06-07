import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase body parsing limits to support base64 document/image uploads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    })
  : null;

// Endpoint to analyze prescriptions
app.post("/api/analyze-prescription", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ 
        error: "Gemini API key is not configured in the workspace secrets. Please ensure GEMINI_API_KEY is defined in settings." 
      });
    }

    const { docName, fileType, base64Data, textData, deviceTime } = req.body;

    const contents: any[] = [];
    if (base64Data) {
      contents.push({
        inlineData: {
          mimeType: fileType || "image/jpeg",
          data: base64Data
        }
      });
    }

    const promptMessage = `You are a professional clinical pharmacist AI assistant. Parse the text or image upload of this doctor's medical prescription or clinical report named "${docName || "prescription"}".
Extract any medication schedule, capsule name, tablet, injection, liquid syrup, or treatment mentioned in it, and create accurate reminders to guide the patient.

The user's current local device time is: "${deviceTime || new Date().toString()}".
Use this actual local device time to contextually ground the reminder alarm hours and minutes:
1. If the user's prescription/notes refer to relative scheduling like "now", "immediately", "after 3 hours", or other relative time-sensitive instructions, calibrate the absolute time using this device time.
2. If specific times are mentioned (e.g., "08:15", "10:30 PM", "9:45 AM"), exactly translate them to the correct 24-hour hour (0 to 23) and minute (0 to 59).
3. If only general times are mentioned (e.g., "morning empty stomach", "after breakfast", "morning", "after lunch", "At Bedtime", "dinner", "evening", "twice daily"), map them to standard local time slots:
   - Morning empty stomach / early morning: 07:00 (hour 7, minute 0)
   - Morning / after breakfast: 08:30 (hour 8, minute 30)
   - Afternoon / after lunch: 13:30 (hour 13, minute 30)
   - Evening: 18:00 (hour 18, minute 0)
   - Night / after dinner: 20:30 (hour 20, minute 30)
   - At bedtime / sleeping: 22:00 (hour 22, minute 0)

Always produce structured JSON specifying:
- doctorName (e.g. "Dr. Sarah Jenkins" or null)
- clinicName (e.g. "St. Jude Hospital" or null)
- date (e.g. "2026-06-07" or null)
- diagnosis (Brief diagnostic assessment or summary of patient complaints/history)
- reminders: An array of medications. For each medication:
  - medicationName (e.g., "Amoxicillin 500mg")
  - dosage (e.g., "1 Capsule", "5ml", "2 drops")
  - timing (e.g., "Before breakfast", "After lunch", "At bedtime", "With meals")
  - hour (Specific typical integer hour of day in 24h format for alarm, e.g., 8 for Breakfast, 13 for Lunch, 20 for Dinner, 22 for Bedtime, 7 for morning empty-stomach)
  - minute (Specific typical integer minute of hour for alarm, e.g., 30 for 8:30 AM, 15 for 8:15 AM, 0 for 8:00 AM)
  - frequency (e.g., "Daily", "Twice a day", "Every 8 hours")
  - additionalNotes (e.g., "Finish the full 5-day course. Do not consume alcohol.")

${textData ? `Document Text:\n"""\n${textData}\n"""` : ""}
If the uploaded document doesn't mention any clear medicines, please try to summarize what you can find, and return an empty reminders list. Avoid inventing medical prescription data.`;

    contents.push(promptMessage);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            doctorName: { type: Type.STRING, description: "Name of the prescribing physician" },
            clinicName: { type: Type.STRING, description: "Name of the clinic, dental center, diagnostic lab, or medical center" },
            date: { type: Type.STRING, description: "Date of medical prescription or test result" },
            diagnosis: { type: Type.STRING, description: "Brief diagnostic notes, clinical symptoms, or health issue mentioned" },
            reminders: {
              type: Type.ARRAY,
              description: "List of medicine remind alarms",
              items: {
                type: Type.OBJECT,
                properties: {
                  medicationName: { type: Type.STRING, description: "Exact label of the medicine" },
                  dosage: { type: Type.STRING, description: "Instructions for quantity of medicine standard dose unit" },
                  timing: { type: Type.STRING, description: "Daily timing related to meals or times of day" },
                  hour: { type: Type.INTEGER, description: "The alarm clock hour (0 to 23) corresponding to the timing" },
                  minute: { type: Type.INTEGER, description: "The alarm clock minute (0 to 59) corresponding to the timing" },
                  frequency: { type: Type.STRING, description: "Dosing frequency instructions" },
                  additionalNotes: { type: Type.STRING, description: "Safety callouts, duration of treatment, or extra notes" }
                },
                required: ["medicationName", "dosage", "timing", "hour", "minute"]
              }
            }
          },
          required: ["reminders"]
        }
      }
    });

    const textResult = response.text;
    if (!textResult) {
      throw new Error("Empty response returned from the model.");
    }

    const parsedData = JSON.parse(textResult.trim());
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Error parsing prescription prescription in API route:", error);
    return res.status(500).json({ error: error.message || "Failed to analyze document" });
  }
});

// Endpoint to generate alarms from manually typed list of medicines
app.post("/api/generate-manual-alarms", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ 
        error: "Gemini API key is not configured in the workspace secrets. Please ensure GEMINI_API_KEY is defined in settings." 
      });
    }

    const { medicines, deviceTime } = req.body;

    if (!medicines || !Array.isArray(medicines) || medicines.length === 0) {
      return res.status(400).json({ error: "Missing or invalid medicines array." });
    }

    const medicineText = medicines
      .map(
        (m, i) =>
          `[Medicine #${i + 1}]
Name: ${m.medicationName}
Scheduled Time of Intake: ${m.timeToHave}
Duration: ${m.duration}`
      )
      .join("\n\n");

    const promptMessage = `You are an expert medical AI assistant. The user has manually registered medicines they need of having.
Create smart reminder alarms and safety advice based on their clinical requirements.

The user's current local device time is: "${deviceTime || new Date().toString()}".
Use this actual local device time to contextually ground the reminder alarm hours and minutes:
1. If the user's manual intake scheduled time of intake refers to relative scheduling like "now", "immediately", "in 2 hours", or other relative instructions, calibrate the absolute time using this device time.
2. If specific times are mentioned (e.g., "08:15", "10:30 PM", "9:45 AM", "14:15"), exactly translate them to the correct 24-hour hour (0 to 23) and minute (0 to 59).
3. If they enter general times (e.g., "morning empty stomach", "after lunch", "At Bedtime", "dinner", "evening", "after dinner"), map them to standard local time slots:
   - Morning empty stomach / early morning: 07:00 (hour 7, minute 0)
   - Morning / after breakfast: 08:30 (hour 8, minute 30)
   - Afternoon / after lunch: 13:30 (hour 13, minute 30)
   - Evening: 18:00 (hour 18, minute 0)
   - Night / after dinner: 20:30 (hour 20, minute 30)
   - At bedtime / sleeping: 22:00 (hour 22, minute 0)

Review the following list of medicine items:
${medicineText}

As a medical AI assistant:
1. Translate the user's input "scheduled time of intake" into a precise 24-hr clock hour integer (from 0 to 23) AND clock minute integer (from 0 to 59).
2. Write a professional dose instruction (e.g., "1 Tablet", "1 Capsule" or "5ml") based on common standards.
3. Formulate custom, safety-compliant "additionalNotes" (e.g., "Take with plenty of water. Keep an eye on blood pressure.", etc.). If the medication is "rest of life", write continuous maintenance advice. If it lists a specific duration (e.g., "5 days"), explicitly remind them in additionalNotes to finish the course.
4. Set an appropriate frequency description (e.g., "Daily", "Every evening", etc.).

Return structured JSON specifying a list of medication reminders.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [promptMessage],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reminders: {
              type: Type.ARRAY,
              description: "List of personalized medication alarms",
              items: {
                type: Type.OBJECT,
                properties: {
                  medicationName: { type: Type.STRING, description: "Name of the medication" },
                  dosage: { type: Type.STRING, description: "Recommended dosage or user preferred" },
                  timing: { type: Type.STRING, description: "Meal relationship or timeframe description, e.g. 'morning', 'after dinner'" },
                  hour: { type: Type.INTEGER, description: "The alarm clock hour (0 to 23) corresponding to the selection" },
                  minute: { type: Type.INTEGER, description: "The alarm clock minute (0 to 59) corresponding to the selection" },
                  frequency: { type: Type.STRING, description: "Dosing frequency statement" },
                  additionalNotes: { type: Type.STRING, description: "Safety advisory, course instructions, and hydration tips" }
                },
                required: ["medicationName", "dosage", "timing", "hour", "minute"]
              }
            }
          },
          required: ["reminders"]
        }
      }
    });

    const textResult = response.text;
    if (!textResult) {
      throw new Error("Empty response returned from the model.");
    }

    const parsedData = JSON.parse(textResult.trim());
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Error in generate-manual-alarms API route:", error);
    return res.status(500).json({ error: error.message || "Failed to generate alarms via AI" });
  }
});

// Endpoint to chat about uploaded documents or medicine questions
app.post("/api/chatbot", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({ 
        error: "Gemini API key is not configured in the workspace secrets. Please ensure GEMINI_API_KEY is defined in settings." 
      });
    }

    const { query, documents, preferredLanguage, chatHistory } = req.body;

    if (!query) {
      return res.status(400).json({ error: "Missing query request." });
    }

    // Format documents context
    const docsSerialized = (documents || [])
      .map((doc: any, i: number) => {
        return `[Document #${i + 1}]
ID: ${doc.id}
Title: ${doc.title}
File Name: ${doc.fileName}
Category: ${doc.mainCategory} (${doc.subcategory})
Personal Remarks / Notes: ${doc.notes || "(None)"}
Uploaded Date: ${doc.uploadedAt || "Unknown"}`;
      })
      .join("\n\n");

    const historySerialized = (chatHistory || [])
      .map((msg: any) => `${msg.sender === "user" ? "User" : "Assistant"}: ${msg.text}`)
      .join("\n");

    const systemPrompt = `You are "LifeVault AI Companion", an expert clinical pharmacist, digital lifestyle advocate, and secure documents companion.
The user is asking questions about their stashed credentials, certificates, ID proofs, and medical documents.

Below is the list of user's uploaded documents in their secure LifeVault container:
${docsSerialized || "No documents uploaded in LifeVault yet."}

Conversation History:
${historySerialized || "No history yet."}

Instructions:
1. Speak in a helpful, empathetic, friendly, and expert tone.
2. Formulate your response in the user's selected language or fallback: "${preferredLanguage || "English"}".
3. When the user asks about a document (e.g., "Where is my passport?", "What did the doctor write on my prescription?"), query the stashed files from the list above, extract details, and answer succinctly.
4. Keep the output clean, formatted with bullet points if helpful, and free from bare internal IDs. Always add helpful medical guidance but include a friendly disclaimer if writing about medication dosages.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        { role: "user", parts: [{ text: `${systemPrompt}\n\nUser Question: ${query}` }] }
      ]
    });

    const reply = response.text || "I apologize, but I could not analyze the requested files.";
    return res.json({ reply });
  } catch (error: any) {
    console.error("Error in chatbot endpoint:", error);
    return res.status(500).json({ error: error.message || "Something went wrong in the AI Companion pipeline." });
  }
});

// Setup Vite development or production routes
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // production build is served from ./dist
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully started on http://localhost:${PORT} under environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();
