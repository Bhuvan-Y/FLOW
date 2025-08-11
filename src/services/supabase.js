import { createClient } from '@supabase/supabase-js';
import { collection, doc, setDoc, getDocs, deleteDoc } from 'firebase/firestore';
import { auth, db } from './firebase.js';

// Replace these with your actual Supabase credentials
const supabaseUrl = 'https://pxffdxxuwaeshpxqeeme.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB4ZmZkeHh1d2Flc2hweHFlZW1lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2MzcwODIsImV4cCI6MjA2NzIxMzA4Mn0.A-Iw89NtFABnhTxsScloVFGWcxO8fg3-SVPHCF38EiU';

// Validate Supabase configuration
if (supabaseUrl === 'YOUR_SUPABASE_URL' || supabaseAnonKey === 'YOUR_SUPABASE_ANON_KEY') {
    console.error('⚠️ Supabase credentials not configured! Please update src/services/supabase.js with your actual credentials.');
    console.error('📖 See SUPABASE_SETUP.md for setup instructions.');
}

// Create Supabase client with error handling
let supabase;
try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
} catch (error) {
    console.error('❌ Failed to create Supabase client:', error);
    console.error('Please check your Supabase URL and API key in src/services/supabase.js');
}

// File Management Functions
export async function uploadProjectFile(file, projectId) {
    if (!supabase) {
        throw new Error('Supabase client not initialized. Please configure your credentials.');
    }

    try {
        // Create a unique file path
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `projects/${projectId}/${fileName}`;

        console.log('Uploading file:', {
            fileName: file.name,
            fileSize: file.size,
            filePath: filePath,
            projectId: projectId
        });

        // Upload file to Supabase Storage
        const { data, error } = await supabase.storage
            .from('project-files')
            .upload(filePath, file, {
                cacheControl: '3600',
                upsert: false
            });

        if (error) {
            console.error('Supabase upload error:', error);
            throw error;
        }

        console.log('File uploaded successfully:', data);

        // Get public URL
        const { data: { publicUrl } } = supabase.storage
            .from('project-files')
            .getPublicUrl(filePath);

        console.log('Public URL generated:', publicUrl);

        // Save file metadata to Firestore (keeping the same structure)
        const filesCollection = collection(db, 'projectFiles');
        const fileDoc = doc(filesCollection);
        await setDoc(fileDoc, {
            id: fileDoc.id,
            projectId,
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type,
            downloadURL: publicUrl,
            storagePath: filePath,
            uploadedAt: new Date().toISOString(),
            uploadedBy: 'public' // Changed from auth.currentUser?.uid to 'public'
        });

        console.log('File metadata saved to Firestore:', fileDoc.id);
        return fileDoc.id;
    } catch (error) {
        console.error('Error uploading file to Supabase:', error);
        throw error;
    }
}

export async function deleteProjectFile(fileId, fileName, projectId, storagePath) {
    if (!supabase) {
        throw new Error('Supabase client not initialized. Please configure your credentials.');
    }

    try {
        // Delete from Supabase Storage
        const { error } = await supabase.storage
            .from('project-files')
            .remove([storagePath]);

        if (error) {
            throw error;
        }

        // Delete from Firestore
        const fileDoc = doc(db, 'projectFiles', fileId);
        await deleteDoc(fileDoc);

        return true;
    } catch (error) {
        console.error('Error deleting file from Supabase:', error);
        throw error;
    }
}

export async function getProjectFiles(projectId) {
    try {
        const filesRef = collection(db, 'projectFiles');
        const querySnapshot = await getDocs(filesRef);
        const files = [];
        querySnapshot.forEach((doc) => {
            const fileData = doc.data();
            if (fileData.projectId === projectId) {
                files.push(fileData);
            }
        });
        return files;
    } catch (error) {
        console.error('Error getting project files:', error);
        throw error;
    }
}

// Test function to verify Supabase connection and bucket
export async function testSupabaseConnection() {
    if (!supabase) {
        throw new Error('Supabase client not initialized');
    }

    try {
        // Test bucket access
        const { data, error } = await supabase.storage
            .from('project-files')
            .list('', { limit: 1 });

        if (error) {
            throw error;
        }

        console.log('✅ Supabase connection successful');
        console.log('✅ Storage bucket "project-files" is accessible');
        return true;
    } catch (error) {
        console.error('❌ Supabase connection test failed:', error);
        throw error;
    }
}

// Export supabase client for other uses
export { supabase }; 