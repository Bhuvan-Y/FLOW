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
            console.log('API Key Check: Starting...');
            const user = auth.currentUser;
            if (!user) {
                console.error('API Key Check: No user logged in');
                throw new Error('No user logged in');
            }
            console.log('API Key Check: User found:', user.uid);

            const userRef = doc(db, 'users', user.uid);
            console.log('API Key Check: Fetching user document...');
            const userDoc = await getDoc(userRef);
            
            if (userDoc.exists()) {
                const userData = userDoc.data();
                const apiKey = userData.geminiApiKey || null;
                console.log('API Key Check: User document found, API key exists:', !!apiKey);
                return apiKey;
            } else {
                console.log('API Key Check: User document does not exist');
            }
            
            return null;
        } catch (error) {
            console.error('API Key Check: Error getting Gemini API key:', error);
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
            console.log('Text extraction: Checking for Gemini API key...');
            const apiKey = await this.getUserGeminiKey();
            if (!apiKey) {
                console.error('Text extraction: No Gemini API key found');
                throw new Error('Gemini API key not found. Please add your API key in your profile settings.');
            }
            console.log('Text extraction: API key found, proceeding with Gemini API call...');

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
            console.log('Starting PDF processing for file:', pdfFile.name, 'Size:', pdfFile.size);
            
            // Convert PDF to text first
            console.log('Step 1: Converting PDF to text...');
            const text = await this.pdfToText(pdfFile);
            
            if (!text || text.trim().length === 0) {
                throw new Error('Could not extract text from PDF. The file might be corrupted or contain only images.');
            }
            
            console.log('Step 2: PDF text extracted successfully, length:', text.length);
            console.log('Step 3: Sending text to Gemini AI for event extraction...');
            
            // Now extract events from the text
            const events = await this.extractEventsFromText(text, context);
            console.log('Step 4: Events extracted successfully:', events.length);
            
            return events;
        } catch (error) {
            console.error('Error extracting events from PDF:', error);
            throw error;
        }
    }

    // PDF to text conversion using multiple approaches
    async pdfToText(pdfFile) {
        try {
            // Try the main PDF.js approach first
            console.log('PDF processing: Trying PDF.js method...');
            return await this.extractTextWithPDFJS(pdfFile);
        } catch (error) {
            console.log('PDF.js approach failed, trying fallback method:', error.message);
            
            // Fallback: Try to extract text using a simpler approach
            try {
                console.log('PDF processing: Trying fallback method...');
                return await this.extractTextFallback(pdfFile);
            } catch (fallbackError) {
                console.error('Fallback method also failed:', fallbackError.message);
                
                // Last resort: Try browser-native text extraction
                try {
                    console.log('PDF processing: Trying browser-native method...');
                    return await this.extractTextBrowserNative(pdfFile);
                } catch (nativeError) {
                    console.error('All PDF processing methods failed:', nativeError.message);
                    throw new Error(`PDF processing failed: ${error.message}. Please use the text input option instead.`);
                }
            }
        }
    }

    // Main PDF.js text extraction method
    async extractTextWithPDFJS(pdfFile) {
        try {
            console.log('PDF.js method: Starting text extraction...');
            
            // Import PDF.js dynamically to avoid SSR issues
            console.log('PDF.js method: Importing PDF.js library...');
            const pdfjsLib = await import('pdfjs-dist');
            console.log('PDF.js method: Library imported successfully');
            
            // Set worker to a string to prevent errors (PDF.js expects a string or undefined)
            try {
                // Set to an empty string which tells PDF.js not to use workers
                pdfjsLib.GlobalWorkerOptions.workerSrc = '';
                console.log('PDF.js method: Worker set to empty string');
            } catch (workerError) {
                console.log('PDF.js method: Empty string failed, trying undefined...');
                try {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = undefined;
                    console.log('PDF.js method: Worker set to undefined');
                } catch (workerError2) {
                    console.log('PDF.js method: Undefined failed, using default...');
                    // Let PDF.js use its default behavior
                }
            }
            
            // Convert file to ArrayBuffer
            console.log('PDF.js method: Converting file to ArrayBuffer...');
            const arrayBuffer = await pdfFile.arrayBuffer();
            console.log('PDF.js method: ArrayBuffer created, size:', arrayBuffer.byteLength);
            
            // Load PDF document with disabled worker
            console.log('PDF.js method: Loading PDF document...');
            const loadingTask = pdfjsLib.getDocument({ 
                data: arrayBuffer,
                useWorkerFetch: false,
                isEvalSupported: false,
                useSystemFonts: true,
                disableWorker: true,
                disableRange: true,
                disableStream: true
            });
            
            const pdf = await loadingTask.promise;
            console.log('PDF.js method: PDF loaded successfully, pages:', pdf.numPages);
            
            // Extract text from all pages
            console.log('PDF.js method: Extracting text from pages...');
            let fullText = '';
            for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
                console.log(`PDF.js method: Processing page ${pageNum}/${pdf.numPages}`);
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();
                
                // Combine text items from the page
                const pageText = textContent.items
                    .map(item => item.str)
                    .join(' ');
                
                fullText += pageText + '\n';
                console.log(`PDF.js method: Page ${pageNum} text length:`, pageText.length);
            }
            
            if (!fullText || fullText.trim().length === 0) {
                throw new Error('No text content found in PDF. The file might contain only images or scanned content.');
            }
            
            console.log('PDF.js method: Text extraction completed, total length:', fullText.length);
            return fullText.trim();
        } catch (error) {
            console.error('PDF.js method: Error during text extraction:', error);
            throw error;
        }
    }

    // Fallback text extraction method
    async extractTextFallback(pdfFile) {
        console.log('Fallback method: Attempting alternative text extraction...');
        
        // This is a simplified approach that might work for some PDFs
        // It's not as comprehensive as PDF.js but can handle basic cases
        
        try {
            console.log('Fallback method: Trying to read file as text...');
            // Try to read the file as text (works for some PDFs)
            const text = await pdfFile.text();
            if (text && text.trim().length > 0) {
                console.log('Fallback method: Text extraction successful, length:', text.length);
                return text.trim();
            } else {
                console.log('Fallback method: No text content found in file');
            }
        } catch (textError) {
            console.log('Fallback method: Text reading failed:', textError.message);
        }
        
        // Try alternative approach: convert to base64 and extract text
        try {
            console.log('Fallback method: Trying base64 conversion...');
            const base64 = await this.fileToBase64(pdfFile);
            // For some PDFs, the base64 string might contain readable text
            const decodedText = atob(base64);
            if (decodedText && decodedText.trim().length > 0) {
                // Extract only printable text characters
                const printableText = decodedText.replace(/[^\x20-\x7E\n\r\t]/g, '');
                if (printableText.trim().length > 100) { // Ensure we have meaningful text
                    console.log('Fallback method: Base64 text extraction successful, length:', printableText.length);
                    return printableText.trim();
                }
            }
        } catch (base64Error) {
            console.log('Fallback method: Base64 conversion failed:', base64Error.message);
        }
        
        // If all else fails, provide a helpful error
        throw new Error('Unable to extract text from this PDF. The file might be image-based, scanned, or in an unsupported format. Please use the text input option instead.');
    }

    // Browser-native text extraction method (last resort)
    async extractTextBrowserNative(pdfFile) {
        console.log('Browser-native method: Starting...');
        
        try {
            // Try using FileReader to read as text
            console.log('Browser-native method: Using FileReader...');
            const text = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    try {
                        const result = reader.result;
                        if (typeof result === 'string' && result.trim().length > 0) {
                            resolve(result);
                        } else {
                            reject(new Error('No text content found'));
                        }
                    } catch (error) {
                        reject(error);
                    }
                };
                reader.onerror = () => reject(new Error('FileReader failed'));
                reader.readAsText(pdfFile);
            });
            
            if (text && text.trim().length > 0) {
                console.log('Browser-native method: FileReader successful, length:', text.length);
                return text.trim();
            }
        } catch (fileReaderError) {
            console.log('Browser-native method: FileReader failed:', fileReaderError.message);
        }
        
        // If FileReader fails, try a different approach
        try {
            console.log('Browser-native method: Trying alternative approach...');
            // Some browsers support reading PDFs as text directly
            if (pdfFile.text) {
                const text = await pdfFile.text();
                if (text && text.trim().length > 0) {
                    console.log('Browser-native method: Direct text reading successful, length:', text.length);
                    return text.trim();
                }
            }
        } catch (directError) {
            console.log('Browser-native method: Direct text reading failed:', directError.message);
        }
        
        throw new Error('Browser-native text extraction failed. This PDF may be image-based or in an unsupported format.');
    }

    // Test method to verify PDF processing capabilities
    async testPDFProcessing(pdfFile) {
        console.log('=== PDF Processing Test ===');
        console.log('File name:', pdfFile.name);
        console.log('File size:', pdfFile.size);
        console.log('File type:', pdfFile.type);
        
        try {
            // Test basic file reading
            console.log('Testing basic file operations...');
            const arrayBuffer = await pdfFile.arrayBuffer();
            console.log('ArrayBuffer created successfully, size:', arrayBuffer.byteLength);
            
            // Test PDF.js import
            console.log('Testing PDF.js library import...');
            const pdfjsLib = await import('pdfjs-dist');
            console.log('PDF.js imported successfully, version:', pdfjsLib.version);
            
            // Test worker configuration
            console.log('Testing worker configuration...');
            try {
                pdfjsLib.GlobalWorkerOptions.workerSrc = '';
                console.log('Worker set to empty string successfully');
            } catch (workerError) {
                console.log('Worker empty string failed, trying undefined...');
                try {
                    pdfjsLib.GlobalWorkerOptions.workerSrc = undefined;
                    console.log('Worker set to undefined successfully');
                } catch (workerError2) {
                    console.log('Worker undefined failed, using default...');
                }
            }
            
            // Test basic PDF loading (without text extraction)
            console.log('Testing basic PDF loading...');
            try {
                const loadingTask = pdfjsLib.getDocument({ 
                    data: arrayBuffer,
                    disableWorker: true,
                    disableRange: true,
                    disableStream: true
                });
                const pdf = await loadingTask.promise;
                console.log('PDF loaded successfully, pages:', pdf.numPages);
                
                return {
                    success: true,
                    message: 'PDF processing capabilities verified',
                    fileInfo: {
                        name: pdfFile.name,
                        size: pdfFile.size,
                        type: pdfFile.type,
                        arrayBufferSize: arrayBuffer.byteLength,
                        pdfjsVersion: pdfjsLib.version,
                        pageCount: pdf.numPages
                    }
                };
            } catch (pdfLoadError) {
                console.log('PDF loading test failed:', pdfLoadError.message);
                return {
                    success: false,
                    error: pdfLoadError.message,
                    message: 'PDF loading failed during test'
                };
            }
        } catch (error) {
            console.error('PDF processing test failed:', error);
            return {
                success: false,
                error: error.message,
                message: 'PDF processing test failed'
            };
        }
    }
}

export const geminiService = new GeminiService(); 