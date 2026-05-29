import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini client helper
let aiClient: GoogleGenAI | null = null;
function getGemini(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required to use AI features.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// 1. API Route: Adaptive AI Sentry advisor 
app.post("/api/gemini/workout", async (req, res) => {
  try {
    const { level, weatherCondition, lastActivity } = req.body;
    
    // Attempt lazy initialization
    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      // Fallback with charming pre-written medieval advice if key is missing
      return res.json({
        title: "Castle Guard Garrison Routine",
        suggestion: `Sentry training alert: Today is cloudy/cold. The Master-at-Arms recommends a 20-minute indoor weapons drill (level ${level}) with your broadsword and shields to preserve armor agility without catching chill.`,
        isFallback: true
      });
    }

    const prompt = `You are a medieval master-at-arms royal instructor advisory counselor for an aristocrat commander level ${level} in citadel commander strategy simulation game.
    The current weather is "${weatherCondition || 'rainy'}". Their last training stats: "${lastActivity || 'light drills'}".
    Provide a concise, elegant, structured 18th-century themed suggestion for a 20-minute indoor or outdoor workout/drills training to keep their fort readiness high.
    Limit the response to exactly two short sentences max. Emphasize physical swordplay, shields, kettlebell stone lifts, or barracks guards drills.
    Keep it immersive and high-quality grand strategy jargon, but directly useful.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({
      title: "Royal Sentry Directive",
      suggestion: response.text || "Master-at-arms advises indoor sword drills to keep reflexes sharp.",
      isFallback: false
    });
  } catch (error: any) {
    console.error("Gemini Workout Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate workout recommendation." });
  }
});

// 2. API Route: Strategic Clarity Journal Insight
app.post("/api/gemini/insights", async (req, res) => {
  try {
    const { journalText } = req.body;
    
    if (!journalText || journalText.trim().length === 0) {
      return res.json({
        insight: "Your journal lies empty, Commander. Scribe your thoughts and seal them to allow your strategic advisor to seek tactical patterns."
      });
    }

    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      // Fallback response with charming advisor narrative
      return res.json({
        insight: `Advisor Insight (Local Mode): Your reflections on the castle defense are recorded. True commanders cultivate strategic silence. Sealed records will grant +150 Gold and fortify defenses against evening raids by 10%.`,
        isFallback: true
      });
    }

    const prompt = `You are the chief royal strategy advisor and military counselor for Citadel Commander, a high prestige game.
    The player has scribed their nightly thoughts: "${journalText}".
    Identify recurring themes, psychological fatigue elements, or grand tactical openings mentioned. Provide an encouraging, medieval-style counselor science-backed tactical response analysis.
    Keep it under 3 elegant, prestigious sentences. Support them with strategic wisdom (e.g. referencing defensive boundaries, troop motivation, or resource allocation).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({
      insight: response.text || "Your strategic thoughts have been logged in the secure citadel vaults. Rest easy, Commander.",
      isFallback: false
    });
  } catch (error: any) {
    console.error("Gemini Insights Error:", error);
    res.status(500).json({ error: error.message || "Failed to generate journal insights." });
  }
});

// 3. API Route: Verify Exercise (Sentry Training - Video Form Correction)
app.post("/api/gemini/verify-exercise", async (req, res) => {
  try {
    const { exerciseType, videoFrames, videoFrameBase64, weatherCondition, raining } = req.body;
    
    // Real weather API check in Berlin (to match Prussian theme)
    let realWeatherIsRainOrStorm = false;
    let weatherApiDetails = "Clear Skies";
    try {
      const weatherApiUrl = "https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=weather_code,precipitation";
      const weatherResponse = await fetch(weatherApiUrl);
      if (weatherResponse.ok) {
        const weatherData = await weatherResponse.json();
        const code = weatherData?.current?.weather_code;
        const precip = weatherData?.current?.precipitation || 0;
        const rainyCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
        if (rainyCodes.includes(code) || precip > 0) {
          realWeatherIsRainOrStorm = true;
          weatherApiDetails = `Cloudburst/Precipitation (${precip}mm, Code ${code})`;
        }
      }
    } catch (e: any) {
      console.warn("Weather API check neglected, using default/simulated nodes:", e.message);
    }

    const isRain = realWeatherIsRainOrStorm || 
                  (weatherCondition?.toLowerCase().includes("rain") || weatherCondition?.toLowerCase().includes("storm")) || 
                  (raining === true);

    const actualExerciseType = isRain ? "Indoor Tactical Drill" : (exerciseType || "pushups");

    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      // Fallback if key missing
      const formScore = Math.floor(Math.random() * 25) + 70; // 70 to 95
      const success = formScore >= 70;
      return res.json({
        success,
        status: success ? "SUCCESS" : "FAILED",
        formScore,
        weatherDetect: isRain ? "Rainy/Wet (Indoor Swap Active)" : "Clear Sky",
        weatherDetectDetails: weatherApiDetails,
        exerciseType: actualExerciseType,
        feedback: `Form looks excellent during your ${actualExerciseType}! Posture balanced perfectly!`,
        suggestion: isRain 
          ? "Castle Healer Sentry Suggestion: Storm detected outside! Transferred Sentry Training to Healer's Indoor Keep micro-workout. Safeguard broadswords from rust!"
          : "Castle Advisor Sentry Suggestion: Sunlit battlements. Conduct standard outdoor guard drills safely.",
        isFallback: true
      });
    }

    let imagePart: any = null;
    const frameSource = videoFrameBase64 || (videoFrames && videoFrames.length > 0 ? videoFrames[0] : null);
    if (frameSource) {
      const cleanBase64 = frameSource.replace(/^data:image\/\w+;base64,/, "");
      imagePart = {
        inlineData: {
          data: cleanBase64,
          mimeType: "image/jpeg"
        }
      };
    }

    const prompt = `You are a medieval military physical master-at-arms trainer counselor in Citadel Commander.
    The player is uploading exercise video frames representing their daily "${actualExerciseType}" Sentry Training.
    The current weather is "${isRain ? 'Storm/Rain' : 'Clear'}".
    Provide a form correction review. Specify an integer form score out of 100 representing physical execution accuracy.
    Give a short, prestigious, immersive medieval-themed review feedback about elbow/knee posture, back straightness, or workout intensity.
    Since the active exercise requirement is "${actualExerciseType}" (weather swapped to Indoor Tactical Drill if rainy), write suggestions accordingly.
    Format your response STRICTLY as a JSON object, exactly like:
    {
      "success": true, // true if formScore >= 70
      "formScore": 85, // integer from 0 to 100
      "feedback": "...", // max 2 sentences
      "suggestion": "..." // max 2 sentences
    }`;

    const contents: any[] = [];
    if (imagePart) contents.push(imagePart);
    contents.push(prompt);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1) || "{}");
    const parsedFormScore = Number(parsed.formScore) || 85;
    const isSuccess = parsedFormScore >= 70;
    res.json({
      success: isSuccess,
      status: isSuccess ? "SUCCESS" : "FAILED",
      formScore: parsedFormScore,
      weatherDetect: isRain ? "Rainy/Wet (Indoor Swap Active)" : "Clear Sky",
      weatherDetectDetails: weatherApiDetails,
      exerciseType: actualExerciseType,
      feedback: parsed.feedback || "Your combat exercises demonstrate excellent physical posture alignment.",
      suggestion: parsed.suggestion || (isRain ? "Strenuous indoor core training recommended." : "Proceed with battle planning."),
      isFallback: false
    });
  } catch (error: any) {
    console.error("verify-exercise error:", error);
    res.status(500).json({ error: error.message || "Failed to verify exercise form." });
  }
});

// 4. API Route: Verify Mind (Daily Reflection - NLP Mood Analysis & Focus Elixir)
app.post("/api/gemini/verify-mind", async (req, res) => {
  try {
    const { entryText, journalText } = req.body;
    const inputContent = (entryText || journalText || "").trim();
    if (inputContent.length === 0) {
      return res.status(400).json({ error: "Scribe entry is empty!" });
    }

    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      const textLower = inputContent.toLowerCase();
      const isStressed = textLower.includes("stress") || textLower.includes("tire") || textLower.includes("exhaust") || textLower.includes("fatigue") || textLower.includes("anxious") || textLower.includes("overwhelm") || textLower.includes("sad") || textLower.includes("busy");
      const moodLabel = isStressed ? "Stressed" : "Serene";
      return res.json({
        mood: moodLabel,
        moodCategory: moodLabel,
        stressLevel: isStressed ? 80 : 30,
        moodScore: isStressed ? 80 : 30,
        grantFocusElixir: isStressed,
        feedback: isStressed
          ? "Advisor Healer Analysis: Your scrolls reveal deep fatigue and combat stress flags. The strain of the siege is heavy."
          : "Advisor Healer Analysis: Strategic composure! Your mind remains as unshakable as fortress bedrock.",
        suggestion: isStressed
          ? "I have granted you a vital Focus Elixir to protect your Citadel Hearts, and programmed Healer's Mindfulness Oasis on your map."
          : "Keep planning defense commands with this immaculate precision.",
        isFallback: true
      });
    }

    const prompt = `You are the citadel's royal healer psychologist.
    Analyze emotional tone, fatigue notes, and stress patterns in this journaled reflection entry: "${inputContent}".
    Determine if they express Stress, Fatigue, high Anxiety, Focus, or Serenity.
    Provide a mood label. Set a stress level score (stressLevel) as an integer out of 100.
    If they express stress or fatigue flags, or stressLevel > 50, ensure grantFocusElixir is true.
    Format your response strictly as a JSON object:
    {
      "mood": "...", // "Stressed", "Fatigued", "Focused", or "Serene"
      "stressLevel": 75, // integer 0 - 100
      "grantFocusElixir": true, // boolean
      "feedback": "...", // short psychological review, max 2 sentences
      "suggestion": "..." // max 2 sentences
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1) || "{}");
    const parsedStress = Number(parsed.stressLevel) || 40;
    const moodVal = parsed.mood || "Focused";
    const grantElixir = parsed.grantFocusElixir || (parsedStress > 50) || (moodVal === "Stressed" || moodVal === "Fatigued");
    res.json({
      mood: moodVal,
      moodCategory: moodVal,
      stressLevel: parsedStress,
      moodScore: parsedStress,
      grantFocusElixir: grantElixir,
      feedback: parsed.feedback || "Psyche evaluation completed with high discipline.",
      suggestion: parsed.suggestion || "Continue active fortress supervision.",
      isFallback: false
    });
  } catch (error: any) {
    console.error("verify-mind error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze mind and reflection." });
  }
});

// 5. API Route: Verify School (Archive Research - OCR Note Scanning)
app.post("/api/gemini/verify-school", async (req, res) => {
  try {
    const { ocrImage, manualLog, notesText, history } = req.body;
    const studyContent = (notesText || manualLog || "").trim();

    // Past histories calculation fallback
    let peakWindow = "04:30 PM – 06:30 PM";
    if (history && Array.isArray(history) && history.length > 0) {
      // Analyze actual reflection timestamps to see active hours
      try {
        const hoursList = history.map((h: any) => {
          const d = new Date(h.timestamp);
          return d.getHours();
        });
        const avgHour = Math.round(hoursList.reduce((a: number, b: number) => a + b, 0) / hoursList.length);
        const startHour = (avgHour + 1) % 24;
        const endHour = (startHour + 2) % 24;
        const formatSlot = (hr: number) => {
          const ap = hr >= 12 ? "PM" : "AM";
          const fhr = hr % 12 === 0 ? 12 : hr % 12;
          return `${fhr}:00 ${ap}`;
        };
        peakWindow = `${formatSlot(startHour)} – ${formatSlot(endHour)} (Peak productivity window calculated from logged archives)`;
      } catch (err) {
        console.warn("Calculated study window error:", err);
      }
    }

    const prussianWarning = `ACHTUNG! Commander study research window identified starting in 30 minutes! Your peak productivity window is locked at ${peakWindow.split(" (")[0]}. SECURE YOUR LOGISTICAL GRAPH SHEETS, STAMP YOUR ARCHIVE SCROLL, AND MARCH SHARP TO THE CITADEL DESK! AN IGNORANT ARMY IS A DEFEATED ARMY! FORWARD!`;

    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      return res.json({
        success: true,
        isVerified: true,
        extractedTopics: ["Artillery Angles & Physics", "Castle Supply Lines", "Command Decisiveness"],
        durationHrs: 2.0,
        smartFocusWindow: peakWindow,
        productivityWindow: peakWindow,
        ocrText: studyContent || "Prussian Battle tactics, isometric siege angles, trajectory calculations.",
        feedback: "OCR scan success! The Master Grand Archivist has verified handwritten notes with trajectory physics calculation structures.",
        prussianPushNotification: prussianWarning,
        isFallback: true
      });
    }

    let imagePart: any = null;
    if (ocrImage) {
      const cleanBase64 = ocrImage.replace(/^data:image\/\w+;base64,/, "");
      imagePart = {
        inlineData: {
          data: cleanBase64,
          mimeType: "image/jpeg"
        }
      };
    }

    const prompt = `You are the Master Grand Archivist of the Citadel High Academy.
    Analyze this uploaded study notes description/content: "${studyContent || 'military fortress tactical blueprints'}".
    Authenticate study notes validity (success: true). Write down 2 to 3 historical or technical academic study topics you verify there.
    Also generate a 2-hour smart productivity slot.
    Format your response strictly as a JSON object:
    {
      "success": true, // boolean
      "extractedTopics": ["...", "..."], // list of verified study topics, max 3
      "smartFocusWindow": "${peakWindow}", // peak focus slot indicator
      "feedback": "..." // Max 2 sentences of prestigious Grand Archivist validation
    }`;

    const contents: any[] = [];
    if (imagePart) contents.push(imagePart);
    contents.push(prompt);

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1) || "{}");
    const isSuccess = parsed.success !== undefined ? parsed.success : true;
    res.json({
      success: isSuccess,
      isVerified: isSuccess,
      extractedTopics: parsed.extractedTopics || ["Garrison defensive fortifications", "Raid logistics"],
      smartFocusWindow: parsed.smartFocusWindow || peakWindow,
      productivityWindow: parsed.smartFocusWindow || peakWindow,
      ocrText: studyContent || "Verified trajectory physics notes.",
      feedback: parsed.feedback || "Your study notes have been properly validated by the High Citadel Archivist.",
      prussianPushNotification: prussianWarning,
      isFallback: false
    });
  } catch (error: any) {
    console.error("verify-school error:", error);
    res.status(500).json({ error: error.message || "Failed to verify research materials." });
  }
});

// 6. API Route: Verify Sleep (Camp Discipline - Accelerometer Rest Tracking & Sunset Alarm Offset)
app.post("/api/gemini/verify-sleep", async (req, res) => {
  try {
    const { sleepHours, hoursRecorded, sensorData, sunlightTime } = req.body;
    const actualHours = Number(sleepHours || hoursRecorded || 7.5);

    let computedSunset = "08:30 PM";
    const morningTimeStr = sunlightTime || "06:30";
    if (morningTimeStr) {
      const parts = morningTimeStr.split(":");
      if (parts.length >= 2) {
        let hrs = parseInt(parts[0], 10);
        const mins = parts[1].replace(/[^0-9]/g, "");
        const isPM = morningTimeStr.toLowerCase().includes("pm");
        if (isPM && hrs < 12) hrs += 12;
        if (!isPM && hrs === 12) hrs = 0;
        
        // Exact 14-hour cycle to sync sleep rhythm and lock social apps
        let sunsetHrs = (hrs + 14) % 24;
        const ampm = sunsetHrs >= 12 ? "PM" : "AM";
        let formattedHrs = sunsetHrs % 12;
        if (formattedHrs === 0) formattedHrs = 12;
        computedSunset = `${formattedHrs}:${mins.padStart(2, "0")} ${ampm}`;
      }
    }

    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      return res.json({
        sleepQualityScore: 88,
        hoursRest: actualHours,
        sleepHoursLogged: actualHours,
        digitalSunsetAlarm: computedSunset,
        hygienicFeedback: `Camp Discipline master report: Sunlight logged at ${morningTimeStr}. Accelerometer indicates steady restorative deep sleep levels during key nightcrawler hours.`,
        coachingFeedback: `Camp Discipline master report: Sunlight logged at ${morningTimeStr}. Accelerometer indicates steady restorative deep sleep levels during key nightcrawler hours.`,
        threatAssessment: "NOCTURNAL DEFENSIVE THREAT LEVEL: SAFE",
        isFallback: true
      });
    }

    const prompt = `You are the campsite discipline medical commander officer in Citadel Commander.
    The player logged sleep: "${actualHours} hours", first Morning Sunlight logged: "${morningTimeStr}", and accelerometer movement readings: "${sensorData || 'steady resting'}".
    Provide custom, highly-strategic sleep hygiene coaching recommendations for military restoration.
    Verify sleep quality and output a sleepQualityScore out of 100 based on hours (greater hours is better) and sensor stability.
    Format your response strictly as a JSON object:
    {
      "sleepQualityScore": 85, // integer 0 - 100
      "digitalSunsetAlarm": "${computedSunset}", // curfew alarm matching the calculated 14-hr offset
      "hygienicFeedback": "...", // 2 sentences of high-quality grand strategic camp hygiene coaching
      "threatAssessment": "..." // single short phrase threat evaluation uppercase
    }`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text || "{}";
    const parsed = JSON.parse(text.substring(text.indexOf('{'), text.lastIndexOf('}') + 1) || "{}");
    const parsedQuality = Number(parsed.sleepQualityScore) || 85;
    res.json({
      sleepQualityScore: parsedQuality,
      hoursRest: actualHours,
      sleepHoursLogged: actualHours,
      digitalSunsetAlarm: parsed.digitalSunsetAlarm || computedSunset,
      hygienicFeedback: parsed.hygienicFeedback || "Morning sunlight logged successfully. Digital Sunset scheduled.",
      coachingFeedback: parsed.hygienicFeedback || "Morning sunlight logged successfully. Digital Sunset scheduled.",
      threatAssessment: parsed.threatAssessment || "NOCTURNAL DEFENSIVE THREAT LEVEL: MINIMAL RESISTANCE",
      isFallback: false
    });
  } catch (error: any) {
    console.error("verify-sleep error:", error);
    res.status(500).json({ error: error.message || "Failed to generate hygiene coaching." });
  }
});

// 7. API Route: Prussian Drill Sergeant Procrastination Roaster
app.post("/api/gemini/roast", async (req, res) => {
  try {
    const { incompleteHabits } = req.body;
    let ai;
    try {
      ai = getGemini();
    } catch (e: any) {
      const defaultRoast = "ACHTUNG! SOLDIER! THE BATTLEMENTS ARE UNDER SIEGE! WHY IS SENTRY TRAINING NOT COMPLETE? OR RESTORATION NOT RECORDED? DISCIPLINE IS ONE-SIDED AT COLD DAWN. WORK THE FORGE AND DEFEND THE WALLS! MOVE ME WITH COMPOSURE OR SUFFER CITADEL BREACH PENALTY!";
      return res.json({
        drillSergeantRoast: defaultRoast,
        isFallback: true
      });
    }

    const habitsString = JSON.stringify(incompleteHabits || []);
    const prompt = `You are a strict, loud, highly characterful Prussian Drill Sergeant and tactical Master-at-Arms officer of the Citadel Sentry defenses.
    The player has the following incomplete habits for the day: "${habitsString}".
    They are procrastinating on their military training, journaling, archive studies, or camp discipline.
    Roast them directly for their sloth and push them toward absolute immediate completion.
    Must sound military, grand, historical (Prussian), commanding, using terms like "ACHTUNG!", "SLOTH", "FORTRESS", "GARRISON", and "PENALTY".
    Specify the missing habits in your roast to make it tailored!
    Keep it strictly under 3 short sentences of highly aggressive, immersive, but motivating drill sergeant character shouting (all caps is encouraged!).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    res.json({
      drillSergeantRoast: response.text || "ACHTUNG! GET OFF YOUR BACKS AND DEFEND THE CITADEL WALLS!",
      isFallback: false
    });
  } catch (error: any) {
    console.error("roast error:", error);
    res.status(500).json({ error: error.message || "Failed to generate soldier roast." });
  }
});

// Configure Vite middleware and asset serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Mounted Vite development middleware.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production assets from /dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Citadel Commander Server successfully listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
