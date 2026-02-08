
import { GoogleGenAI, Type } from "@google/genai";
import { ScheduleGenerationRequest, Match, MatchAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateTournamentSchedule = async (request: ScheduleGenerationRequest): Promise<Match[]> => {
  const { tournamentName, startDate, endDate, teams, venues, format } = request;

  const prompt = `Act as a professional Cricket Tournament Director. 
  Generate a high-performance, conflict-free schedule for "${tournamentName}".
  
  Tournament Details:
  - Format: ${format}
  - Dates: From ${startDate} to ${endDate}
  - Teams: ${teams.map(t => t.name).join(", ")}
  - Venues: ${venues.map(v => v.name).join(", ")}

  Scheduling Hard Constraints (MANDATORY):
  1. No team plays twice in 24 hours (Mandatory rest day).
  2. Each venue can host only ONE match per day.
  3. Fair venue rotation: No team should play at the same venue more than twice in a row.
  4. Logical progression: League/Group matches must happen before Semi-Finals/Finals.
  5. If ${format} is 'Round Robin', every team MUST play every other team exactly once.
  
  Please provide a structured list of matches in JSON format. Use realistic match times (e.g., 10:00 AM, 02:30 PM, 07:00 PM).`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            team1: { type: Type.STRING },
            team2: { type: Type.STRING },
            date: { type: Type.STRING },
            time: { type: Type.STRING },
            venue: { type: Type.STRING },
            stage: { type: Type.STRING },
          },
          required: ["id", "team1", "team2", "date", "time", "venue", "stage"],
        },
      },
    },
  });

  try {
    const resultText = response.text?.trim() || "[]";
    return JSON.parse(resultText);
  } catch (error) {
    console.error("Failed to parse AI response:", error);
    throw new Error("The AI generated an invalid schedule format.");
  }
};

export const analyzeMatchup = async (match: Match, tournament: string): Promise<MatchAnalysis> => {
  const prompt = `Analyze this cricket match in the "${tournament}" tournament:
  Matchup: ${match.team1} vs ${match.team2}
  Venue: ${match.venue}
  Stage: ${match.stage}

  Provide a professional sports broadcaster's preview. Include:
  1. A tactical "Scout Report" summary.
  2. Two "Key Players to Watch" (make up names if needed).
  3. A win probability percentage for each team.
  4. A tactical note about the venue's likely impact.`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          preview: { type: Type.STRING },
          keyPlayers: { type: Type.ARRAY, items: { type: Type.STRING } },
          winProbability: {
            type: Type.OBJECT,
            properties: {
              team1: { type: Type.NUMBER },
              team2: { type: Type.NUMBER }
            }
          },
          tacticalNote: { type: Type.STRING }
        },
        required: ["preview", "keyPlayers", "winProbability", "tacticalNote"]
      },
    },
  });

  return JSON.parse(response.text?.trim() || "{}");
};
