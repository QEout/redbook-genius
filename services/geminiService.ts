import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GeneratedContent, VibeType, Comment, EngagementStats } from "../types";

const SYSTEM_INSTRUCTION = `
You are a top-tier Xiaohongshu (Little Red Book) content creator and operation expert. 
Your goal is to write viral, engaging, and platform-native content based on images and a topic.

Adhere to these rules:
1. **Title**: Must be catchy, use emojis, and click-baity (in a good way). Max 20 chars.
2. **Content**: 
   - Use the "Xiaohongshu style" (lots of emojis, short paragraphs, conversational tone).
   - Structure with bullet points or clear sections.
   - Use specific emojis like ✨, 🌸, 💡, ‼️, 🍠.
   - Address the audience as "jiemei" (sisters) or "bao" (babe) depending on the vibe.
   - For "Product Promotion", focus on benefits, pain points, and usage scenarios.
   - For "Store Visit", focus on atmosphere, photo spots, and hidden gems.
3. **Tags**: Include 5-8 relevant and high-traffic hashtags.

Return the result STRICTLY as JSON.
`;

const RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: "The catchy title of the post, including emojis.",
    },
    content: {
      type: Type.STRING,
      description: "The main body content of the post, formatted with emojis and line breaks.",
    },
    tags: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: "An array of hashtags without the # symbol.",
    },
  },
  required: ["title", "content", "tags"],
};

// Helper to convert File to Base64
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const generatePostContent = async (
  imageFiles: File[],
  topic: string,
  vibe: VibeType
): Promise<GeneratedContent> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      throw new Error("API Key is missing in environment variables.");
    }

    const ai = new GoogleGenAI({ apiKey });
    
    // Convert all images to base64
    const imageParts = await Promise.all(
      imageFiles.map(async (file) => {
        const base64 = await fileToBase64(file);
        return {
          inlineData: {
            data: base64,
            mimeType: file.type,
          },
        };
      })
    );
    
    const prompt = `
    Analyze the ${imageFiles.length} attached image(s) and write a Xiaohongshu post about: "${topic}".
    The desired vibe/tone is: "${vibe}".
    
    Make sure the content matches the visual details in the images.
    If multiple images are provided, synthesize the details from all of them.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
      contents: {
        parts: [
          ...imageParts,
          {
            text: prompt,
          },
        ],
      },
    });

    if (!response.text) {
      throw new Error("No response text received from Gemini.");
    }

    const jsonResult = JSON.parse(response.text) as GeneratedContent;
    return jsonResult;

  } catch (error) {
    console.error("Gemini Generation Error:", error);
    throw error;
  }
};

export const generateImageFromTopic = async (topic: string): Promise<string> => {
    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key missing");
        const ai = new GoogleGenAI({ apiKey });

        const prompt = `Create a high-quality, aesthetic, lifestyle photography image suitable for a viral Xiaohongshu (Little Red Book) post. 
        Topic: "${topic}". 
        Style: clean, bright, authentic, influencer style, highly detailed, soft natural lighting. 
        Aspect Ratio: 3:4 (Portrait).`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: {
                parts: [{ text: prompt }]
            },
            config: {
                imageConfig: {
                    aspectRatio: "3:4"
                }
            }
        });

        // Find image part
        let base64Image = "";
        if (response.candidates && response.candidates[0].content.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    base64Image = part.inlineData.data;
                    break;
                }
            }
        }

        if (!base64Image) {
            throw new Error("No image generated.");
        }

        return base64Image;

    } catch (error) {
        console.error("Image Generation Error:", error);
        throw error;
    }
};

export const optimizeImage = async (
    sourceFile: File, 
    customPrompt: string, 
    referenceFile?: File
): Promise<string> => {
    try {
        const apiKey = process.env.API_KEY;
        if (!apiKey) throw new Error("API Key missing");
        const ai = new GoogleGenAI({ apiKey });

        const parts: any[] = [];

        // 1. Add Source Image
        const sourceBase64 = await fileToBase64(sourceFile);
        parts.push({
            inlineData: {
                data: sourceBase64,
                mimeType: sourceFile.type
            }
        });

        // 2. Add Reference Image if exists
        if (referenceFile) {
            const refBase64 = await fileToBase64(referenceFile);
            parts.push({
                inlineData: {
                    data: refBase64,
                    mimeType: referenceFile.type
                }
            });
        }

        // 3. Construct Prompt
        let finalPrompt = "";
        if (referenceFile) {
            finalPrompt = `
            You are an expert image editor.
            The FIRST image provided is the SOURCE content.
            The SECOND image provided is the STYLE REFERENCE.
            
            Task: Re-imagine the SOURCE image by applying the lighting, color palette, and mood of the STYLE REFERENCE image. 
            Keep the main subject and composition of the source image intact, but transform its aesthetic.
            
            User additional instructions: "${customPrompt || 'Perfectly blend the style.'}"
            
            Output Requirements: High resolution, photorealistic, premium social media quality.
            `;
        } else {
             finalPrompt = `
             You are an expert image editor.
             The image provided is the SOURCE.
             
             Task: Edit/Enhance this image based on the user's instruction: "${customPrompt || 'Make it a viral high-quality social media photo'}"
             
             If the instruction is generic, focus on: Brighter lighting, sharper details, vibrant colors, and clean composition suitable for Xiaohongshu.
             
             Output Requirements: High resolution, photorealistic.
             `;
        }

        parts.push({ text: finalPrompt });

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-image",
            contents: {
                parts: parts
            }
        });

         // Find image part
         let base64Image = "";
         if (response.candidates && response.candidates[0].content.parts) {
             for (const part of response.candidates[0].content.parts) {
                 if (part.inlineData) {
                     base64Image = part.inlineData.data;
                     break;
                 }
             }
         }
 
         if (!base64Image) {
             throw new Error("No optimized image returned.");
         }
 
         return base64Image;

    } catch (error) {
        console.error("Image Optimization Error:", error);
        throw error;
    }
}

const COMMENTS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    comments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          username: {
            type: Type.STRING,
            description: "A realistic Chinese username/nickname for Xiaohongshu users",
          },
          content: {
            type: Type.STRING,
            description: "The comment content with emojis",
          },
          sentiment: {
            type: Type.STRING,
            description: "positive, question, or neutral",
            enum: ["positive", "question", "neutral"],
          },
        },
        required: ["username", "content", "sentiment"],
      },
      description: "Array of 5-8 predicted comments",
    },
    engagement: {
      type: Type.OBJECT,
      properties: {
        likes: {
          type: Type.STRING,
          description: "Predicted likes count, formatted like '1.2w' or '5201'",
        },
        favorites: {
          type: Type.STRING,
          description: "Predicted favorites count, formatted like '3456' or '1.5w'",
        },
        comments: {
          type: Type.STRING,
          description: "Predicted comments count, formatted like '808' or '2.3w'",
        },
      },
      required: ["likes", "favorites", "comments"],
    },
  },
  required: ["comments", "engagement"],
};

export const generateComments = async (
  postContent: GeneratedContent
): Promise<{ comments: Comment[]; engagement: EngagementStats }> => {
  try {
    const apiKey = process.env.API_KEY;
    if (!apiKey) throw new Error("API Key is missing");

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
    You are a Xiaohongshu community analyst. Based on the following post, generate 5-8 realistic and diverse comments AND predict engagement metrics.
    
    Post Title: "${postContent.title}"
    Post Content: "${postContent.content}"
    Post Tags: ${postContent.tags.join(", ")}
    
    Generate comments with variety:
    - Some positive/praising (with emojis like 😍, 💕, ✨, 🔥)
    - Some asking questions or for links/details (like "求链接", "哪里买的")
    - Some neutral observations or relatable responses
    
    Make usernames realistic Chinese nicknames (like "小仙女Amy", "吃货探店日记", "努力的打工人").
    
    Also predict realistic engagement numbers (likes, favorites, comments) based on:
    - Content quality and virality potential
    - Topic relevance and trending value
    - Emotional appeal
    
    Format numbers like real Xiaohongshu:
    - Use "w" for 万 (10,000+), e.g., "1.2w", "5.6w"
    - For smaller numbers, use exact counts: "808", "5201", "3456"
    - Likes should typically be highest, then favorites, then comments
    - High-quality viral posts: likes 5w-50w+
    - Good engaging posts: likes 5000-50000
    - Average posts: likes 500-5000
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseSchema: COMMENTS_SCHEMA,
      },
      contents: {
        parts: [{ text: prompt }],
      },
    });

    if (!response.text) {
      throw new Error("No response from Gemini");
    }

    const result = JSON.parse(response.text);
    return result;

  } catch (error) {
    console.error("Comments Generation Error:", error);
    throw error;
  }
};