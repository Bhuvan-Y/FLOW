import firestoreUsageMonitor from '../services/firestoreUsage.js';

// Utility class to handle Firestore usage updates
class FirestoreUsageTriggers {
    constructor() {
        this.isInitialized = false;
    }

    // Initialize the triggers
    init() {
        if (this.isInitialized) return;
        
        // Start the usage monitor
        firestoreUsageMonitor.startMonitoring();
        
        // Set up global event listeners for data changes
        this.setupGlobalListeners();
        
        this.isInitialized = true;
        console.log('Firestore usage triggers initialized');
    }

    // Set up global event listeners
    setupGlobalListeners() {
        // Listen for custom data change events
        window.addEventListener('dataChanged', () => {
            this.triggerUsageUpdate();
        });

        // Listen for task status changes
        window.addEventListener('taskStatusChanged', () => {
            this.triggerUsageUpdate();
        });

        // Listen for project changes
        window.addEventListener('projectChanged', () => {
            this.triggerUsageUpdate();
        });

        // Listen for team member changes
        window.addEventListener('teamMemberChanged', () => {
            this.triggerUsageUpdate();
        });

        // Listen for calendar event changes
        window.addEventListener('calendarEventChanged', () => {
            this.triggerUsageUpdate();
        });

        // Listen for file uploads
        window.addEventListener('fileUploaded', () => {
            this.triggerUsageUpdate();
        });
    }

    // Trigger usage update
    triggerUsageUpdate() {
        console.log('Triggering Firestore usage update...');
        firestoreUsageMonitor.refresh();
    }

    // Manual trigger for specific collection
    triggerCollectionUpdate(collectionName) {
        console.log(`Triggering update for collection: ${collectionName}`);
        firestoreUsageMonitor.refresh();
    }

    // Get current usage data
    getCurrentUsage() {
        return firestoreUsageMonitor.getUsageData();
    }

    // Get usage statistics
    getUsageStats() {
        return firestoreUsageMonitor.getUsageStats();
    }

    // Subscribe to usage updates
    subscribe(callback) {
        return firestoreUsageMonitor.subscribe(callback);
    }

    // Cleanup
    destroy() {
        firestoreUsageMonitor.destroy();
        this.isInitialized = false;
    }
}

// Create singleton instance
const firestoreUsageTriggers = new FirestoreUsageTriggers();

// Auto-initialize when module is imported
firestoreUsageTriggers.init();

export default firestoreUsageTriggers; 