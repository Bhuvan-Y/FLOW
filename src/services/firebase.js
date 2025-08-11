import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, getDocs, updateDoc, deleteDoc, query, where, orderBy, addDoc, onSnapshot } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: "AIzaSyDZM0iIBRURNF5s1AXAgCLTwX9QdjAdqiM",
    authDomain: "workm-adf4a.firebaseapp.com",
    databaseURL: "https://workm-adf4a-default-rtdb.firebaseio.com",
    projectId: "workm-adf4a",
    storageBucket: "workm-adf4a.firebasestorage.app",
    messagingSenderId: "291948084144",
    appId: "1:291948084144:web:cc2a69b908552fd14b7475",
    measurementId: "G-V33VT56HGL"
  };

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);



// Check if master email exists
export async function checkMasterEmail() {
    try {
        const masterEmailDoc = await getDoc(doc(db, 'settings', 'masterEmail'));
        return masterEmailDoc.exists() ? masterEmailDoc.data().email : null;
    } catch (error) {
        console.error('Error checking master email:', error);
        return null;
    }
}

// Set master email
export async function setMasterEmail(email) {
    try {
        await setDoc(doc(db, 'settings', 'masterEmail'), {
            email,
            createdAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('Error setting master email:', error);
        return false;
    }
}

// Task Management
export async function createTask(taskData) {
    try {
        const tasksCollection = collection(db, 'tasks');
        const taskDoc = doc(tasksCollection);
        await setDoc(taskDoc, {
            ...taskData,
            id: taskDoc.id,
            createdAt: taskData.createdAt || new Date().toISOString(),
            status: taskData.status || 'todo'
        });
        return taskDoc.id;
    } catch (error) {
        console.error('Error creating task:', error);
        throw error;
    }
}

export async function updateTask(taskId, taskData) {
    try {
        const taskDoc = doc(db, 'tasks', taskId);
        await updateDoc(taskDoc, {
            ...taskData,
            updatedAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('Error updating task:', error);
        throw error;
    }
}

export async function updateTaskStatus(taskId, newStatus) {
    try {
        const taskDoc = doc(db, 'tasks', taskId);
        await updateDoc(taskDoc, {
            status: newStatus,
            updatedAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('Error updating task status:', error);
        throw error;
    }
}

export async function getTasks(projectId) {
    try {
        const tasksRef = collection(db, 'tasks');
        const querySnapshot = await getDocs(tasksRef);
        const tasks = [];
        querySnapshot.forEach((doc) => {
            const taskData = doc.data();
            if (taskData.projectId === projectId) {
                tasks.push(taskData);
            }
        });
        return tasks;
    } catch (error) {
        console.error('Error getting tasks:', error);
        throw error;
    }
}

export async function deleteTask(taskId) {
    try {
        const taskDoc = doc(db, 'tasks', taskId);
        await deleteDoc(taskDoc);
        return true;
    } catch (error) {
        console.error('Error deleting task:', error);
        throw error;
    }
}

// Project Management
export async function createProject(projectData) {
    try {
        const projectsCollection = collection(db, 'projects');
        const projectDoc = doc(projectsCollection);
        await setDoc(projectDoc, {
            ...projectData,
            id: projectDoc.id,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });
        return projectDoc.id;
    } catch (error) {
        console.error('Error creating project:', error);
        throw error;
    }
}

export async function updateProject(projectId, projectData) {
    try {
        const projectDoc = doc(db, 'projects', projectId);
        await updateDoc(projectDoc, {
            ...projectData,
            updatedAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('Error updating project:', error);
        throw error;
    }
}

// Calendar Event Management
export async function createCalendarEvent(eventData) {
    try {
        const eventsCollection = collection(db, 'calendarEvents');
        const eventDoc = await addDoc(eventsCollection, {
            ...eventData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            createdBy: auth.currentUser?.uid || null
        });
        return eventDoc.id;
    } catch (error) {
        console.error('Error creating calendar event:', error);
        throw error;
    }
}

export async function updateCalendarEvent(eventId, eventData) {
    try {
        const eventDoc = doc(db, 'calendarEvents', eventId);
        await updateDoc(eventDoc, {
            ...eventData,
            updatedAt: new Date().toISOString()
        });
        return true;
    } catch (error) {
        console.error('Error updating calendar event:', error);
        throw error;
    }
}

export async function deleteCalendarEvent(eventId) {
    try {
        const eventDoc = doc(db, 'calendarEvents', eventId);
        await deleteDoc(eventDoc);
        return true;
    } catch (error) {
        console.error('Error deleting calendar event:', error);
        throw error;
    }
}

export async function getCalendarEvents(startDate = null, endDate = null) {
    try {
        const eventsRef = collection(db, 'calendarEvents');
        let q = eventsRef;
        
        // If date range is provided, filter by date
        if (startDate && endDate) {
            q = query(
                eventsRef,
                where('start', '>=', startDate.toISOString()),
                where('start', '<=', endDate.toISOString()),
                orderBy('start', 'asc')
            );
        } else {
            q = query(eventsRef, orderBy('start', 'asc'));
        }
        
        const querySnapshot = await getDocs(q);
        const events = [];
        querySnapshot.forEach((doc) => {
            const eventData = doc.data();
            events.push({
                id: doc.id,
                ...eventData,
                start: new Date(eventData.start),
                end: new Date(eventData.end)
            });
        });
        return events;
    } catch (error) {
        console.error('Error getting calendar events:', error);
        throw error;
    }
}

export async function getCalendarEvent(eventId) {
    try {
        const eventDoc = doc(db, 'calendarEvents', eventId);
        const eventSnapshot = await getDoc(eventDoc);
        
        if (eventSnapshot.exists()) {
            const eventData = eventSnapshot.data();
            return {
                id: eventSnapshot.id,
                ...eventData,
                start: new Date(eventData.start),
                end: new Date(eventData.end)
            };
        }
        return null;
    } catch (error) {
        console.error('Error getting calendar event:', error);
        throw error;
    }
}

export async function getEventsForDate(date) {
    try {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        return await getCalendarEvents(startOfDay, endOfDay);
    } catch (error) {
        console.error('Error getting events for date:', error);
        throw error;
    }
}

export async function getUpcomingEvents(limit = 5) {
    try {
        const now = new Date();
        const eventsRef = collection(db, 'calendarEvents');
        const q = query(
            eventsRef,
            where('start', '>=', now.toISOString()),
            orderBy('start', 'asc')
        );
        
        const querySnapshot = await getDocs(q);
        const events = [];
        querySnapshot.forEach((doc) => {
            const eventData = doc.data();
            events.push({
                id: doc.id,
                ...eventData,
                start: new Date(eventData.start),
                end: new Date(eventData.end)
            });
        });
        
        return events.slice(0, limit);
    } catch (error) {
        console.error('Error getting upcoming events:', error);
        throw error;
    }
}

// Auto-delete completed events after 24 hours
export async function deleteCompletedEvents() {
    try {
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - (24 * 60 * 60 * 1000)); // 24 hours ago
        
        const eventsRef = collection(db, 'calendarEvents');
        const q = query(
            eventsRef,
            where('end', '<', twentyFourHoursAgo.toISOString())
        );
        
        const querySnapshot = await getDocs(q);
        const deletePromises = [];
        
        querySnapshot.forEach((doc) => {
            console.log(`Deleting completed event: ${doc.id} - ${doc.data().title}`);
            deletePromises.push(deleteDoc(doc.ref));
        });
        
        if (deletePromises.length > 0) {
            await Promise.all(deletePromises);
            console.log(`Deleted ${deletePromises.length} completed events`);
        }
        
        return deletePromises.length;
    } catch (error) {
        console.error('Error deleting completed events:', error);
        throw error;
    }
}

// Get completed events (for debugging/testing)
export async function getCompletedEvents() {
    try {
        const now = new Date();
        const eventsRef = collection(db, 'calendarEvents');
        const q = query(
            eventsRef,
            where('end', '<', now.toISOString()),
            orderBy('end', 'desc')
        );
        
        const querySnapshot = await getDocs(q);
        const events = [];
        querySnapshot.forEach((doc) => {
            const eventData = doc.data();
            events.push({
                id: doc.id,
                ...eventData,
                start: new Date(eventData.start),
                end: new Date(eventData.end)
            });
        });
        
        return events;
    } catch (error) {
        console.error('Error getting completed events:', error);
        throw error;
    }
}

// Export Firebase instances and Firestore functions
export { auth, db, collection, getDocs, doc, setDoc, getDoc, updateDoc, deleteDoc, addDoc, query, where, orderBy, onSnapshot }; 