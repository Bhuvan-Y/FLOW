// Gemini AI Service for Event Extraction and Scheduling
import { auth } from './firebase.js';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase.js';

class GeminiService {
    constructor() {
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    }

    // Get user's Gemini API key from their profile
    async getUserGeminiKey() {
        try {
            const user = auth.currentUser;
            if (!user) {
                throw new Error('No user logged in');
            }

            const userRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userRef);
            
            if (userDoc.exists()) {
                const userData = userDoc.data();
                return userData.geminiApiKey || null;
            }
            
            return null;
        } catch (error) {
            console.error('Error getting Gemini API key:', error);
            return null;
        }
    }

    // Save user's Gemini API key to their profile
    async saveGeminiKey(apiKey) {
        try {
            const user = auth.currentUser;
            if (!user) {
                throw new Error('No user logged in');
            }

            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                geminiApiKey: apiKey,
                updatedAt: new Date().toISOString()
            });

            return true;
        } catch (error) {
            console.error('Error saving Gemini API key:', error);
            throw error;
        }
    }

    // Convert file to base64 for image/PDF processing
    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = error => reject(error);
        });
    }

    // Extract events from text content
    async extractEventsFromText(text, context = '') {
        try {
            const apiKey = await this.getUserGeminiKey();
            if (!apiKey) {
                throw new Error('Gemini API key not found. Please add your API key in your profile settings.');
            }

            const prompt = `You are an AI assistant that extracts event information from text and converts it into structured calendar events. 

Context: ${context}

Text to analyze: ${text}

Please extract all events and return them in the following JSON format:
{
  "events": [
    {
      "title": "Event title",
      "description": "Event description",
      "start": "YYYY-MM-DDTHH:MM",
      "end": "YYYY-MM-DDTHH:MM", 
      "category": "Meeting|Design|Client|Testing|Review|Training",
      "location": "Event location if mentioned",
      "priority": "low|medium|high"
    }
  ]
}

Rules:
- If only date is mentioned without time, assume 9:00 AM start and 10:00 AM end
- If only time is mentioned without date, use today's date
- If no end time is mentioned, assume 1 hour duration
- Categorize events appropriately based on content
- Set priority based on urgency indicators in the text
- Return only valid JSON, no additional text`;

            const response = await fetch(`${this.baseUrl}?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                {
                                    text: prompt
                                }
                            ]
                        }
                    ]
                })
            });

            if (!response.ok) {
                throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
                throw new Error('Invalid response from Gemini API');
            }

            const responseText = data.candidates[0].content.parts[0].text;
            
            // Extract JSON from response
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not parse JSON response from Gemini');
            }

            const eventsData = JSON.parse(jsonMatch[0]);
            return eventsData.events || [];

        } catch (error) {
            console.error('Error extracting events from text:', error);
            throw error;
        }
    }

    // Extract events from image
    async extractEventsFromImage(imageFile, context = '') {
        try {
            const apiKey = await this.getUserGeminiKey();
            if (!apiKey) {
                throw new Error('Gemini API key not found. Please add your API key in your profile settings.');
            }

            const base64Image = await this.fileToBase64(imageFile);
            
            const prompt = `You are an AI assistant that extracts event information from images and converts it into structured calendar events. 

Context: ${context}

Please analyze this image and extract all events, returning them in the following JSON format:
{
  "events": [
    {
      "title": "Event title",
      "description": "Event description", 
      "start": "YYYY-MM-DDTHH:MM",
      "end": "YYYY-MM-DDTHH:MM",
      "category": "Meeting|Design|Client|Testing|Review|Training",
      "location": "Event location if mentioned",
      "priority": "low|medium|high"
    }
  ]
}

Rules:
- If only date is mentioned without time, assume 9:00 AM start and 10:00 AM end
- If only time is mentioned without date, use today's date
- If no end time is mentioned, assume 1 hour duration
- Categorize events appropriately based on content
- Set priority based on urgency indicators in the image
- Return only valid JSON, no additional text`;

            const response = await fetch(`${this.baseUrl}?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [
                                {
                                    text: prompt
                                },
                                {
                                    inline_data: {
                                        mime_type: imageFile.type,
                                        data: base64Image
                                    }
                                }
                            ]
                        }
                    ]
                })
            });

            if (!response.ok) {
                throw new Error(`Gemini API error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            
            if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
                throw new Error('Invalid response from Gemini API');
            }

            const responseText = data.candidates[0].content.parts[0].text;
            
            // Extract JSON from response
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not parse JSON response from Gemini');
            }

            const eventsData = JSON.parse(jsonMatch[0]);
            return eventsData.events || [];

        } catch (error) {
            console.error('Error extracting events from image:', error);
            throw error;
        }
    }

    // Extract events from PDF (convert to text first)
    async extractEventsFromPDF(pdfFile, context = '') {
        try {
            // Convert PDF to text first
            const text = await this.pdfToText(pdfFile);
            if (!text || text.trim().length === 0) {
                throw new Error('Could not extract text from PDF. The file might be corrupted or contain only images.');
            }
            return await this.extractEventsFromText(text, context);
        } catch (error) {
            console.error('Error extracting events from PDF:', error);
            throw error;
        }
    }

    // PDF to text conversion using PDF.js (browser-compatible)
    async pdfToText(pdfFile) {
        try {
            // Try the main PDF.js approach first
            return await this.extractTextWithPDFJS(pdfFile);
        } catch (error) {
            console.log('PDF.js approach failed, trying fallback method:', error.message);
            
            // Fallback: Try to extract text using a simpler approach
            try {
                return await this.extractTextFallback(pdfFile);
            } catch (fallbackError) {
                console.error('Both PDF processing methods failed:', fallbackError.message);
                throw error; // Throw the original error for better debugging
            }
        }
    }

    // Main PDF.js text extraction method
    async extractTextWithPDFJS(pdfFile) {
        // Import PDF.js dynamically to avoid SSR issues
        const pdfjsLib = await import('pdfjs-dist');
        
        // Disable worker for browser compatibility
        pdfjsLib.GlobalWorkerOptions.workerSrc = false;
        
        // Convert file to ArrayBuffer
        const arrayBuffer = await pdfFile.arrayBuffer();
        
        // Load PDF document with disabled worker
        const loadingTask = pdfjsLib.getDocument({ 
            data: arrayBuffer,
            useWorkerFetch: false,
            isEvalSupported: false,
            useSystemFonts: true
        });
        
        const pdf = await loadingTask.promise;
        console.log('PDF loaded successfully, pages:', pdf.numPages);
        
        // Extract text from all pages
        let fullText = '';
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            
            // Combine text items from the page
            const pageText = textContent.items
                .map(item => item.str)
                .join(' ');
            
            fullText += pageText + '\n';
        }
        
        if (!fullText || fullText.trim().length === 0) {
            throw new Error('No text content found in PDF. The file might contain only images or scanned content.');
        }
        
        console.log('PDF text extracted successfully, length:', fullText.length);
        return fullText.trim();
    }

    // Fallback text extraction method
    async extractTextFallback(pdfFile) {
        // This is a simplified approach that might work for some PDFs
        // It's not as comprehensive as PDF.js but can handle basic cases
        
        try {
            // Try to read the file as text (works for some PDFs)
            const text = await pdfFile.text();
            if (text && text.trim().length > 0) {
                console.log('Fallback text extraction successful, length:', text.length);
                return text.trim();
            }
        } catch (textError) {
            console.log('Text fallback failed:', textError.message);
        }
        
        // If all else fails, provide a helpful error
        throw new Error('Unable to extract text from this PDF. The file might be image-based, scanned, or in an unsupported format. Please use the text input option instead.');
    }
}

export const geminiService = new GeminiService(); 