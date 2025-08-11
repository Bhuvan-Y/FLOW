import { db } from './firebase.js';
import { collection, getDocs, onSnapshot, doc, getDoc } from 'firebase/firestore';

class FirestoreUsageMonitor {
    constructor() {
        this.usageData = {
            totalBytes: 0,
            collections: {},
            lastUpdated: null,
            listeners: new Map()
        };
        this.subscribers = new Set();
        this.isMonitoring = false;
        this.collections = ['users', 'projects', 'tasks', 'calendarEvents', 'projectFiles'];
    }

    // Start real-time monitoring
    startMonitoring() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        console.log('Starting real-time Firestore usage monitoring...');
        
        // Set up real-time listeners for each collection
        this.collections.forEach(collectionName => {
            this.setupCollectionListener(collectionName);
        });
        
        // Initial fetch
        this.fetchAllCollections();
    }

    // Stop monitoring
    stopMonitoring() {
        if (!this.isMonitoring) return;
        
        this.isMonitoring = false;
        console.log('Stopping Firestore usage monitoring...');
        
        // Remove all listeners
        this.usageData.listeners.forEach(unsubscribe => {
            if (unsubscribe) unsubscribe();
        });
        this.usageData.listeners.clear();
    }

    // Set up real-time listener for a collection
    setupCollectionListener(collectionName) {
        try {
            const collectionRef = collection(db, collectionName);
            const unsubscribe = onSnapshot(collectionRef, (snapshot) => {
                console.log(`Collection ${collectionName} changed, updating usage...`);
                this.updateCollectionData(collectionName, snapshot);
                this.calculateTotalUsage();
                this.notifySubscribers();
            }, (error) => {
                console.error(`Error listening to ${collectionName}:`, error);
            });
            
            this.usageData.listeners.set(collectionName, unsubscribe);
        } catch (error) {
            console.error(`Failed to set up listener for ${collectionName}:`, error);
        }
    }

    // Fetch all collections initially
    async fetchAllCollections() {
        try {
            for (const collectionName of this.collections) {
                await this.fetchCollection(collectionName);
            }
            this.calculateTotalUsage();
            this.notifySubscribers();
        } catch (error) {
            console.error('Error fetching initial collection data:', error);
        }
    }

    // Fetch a single collection
    async fetchCollection(collectionName) {
        try {
            const collectionRef = collection(db, collectionName);
            const snapshot = await getDocs(collectionRef);
            this.updateCollectionData(collectionName, snapshot);
        } catch (error) {
            console.error(`Error fetching ${collectionName}:`, error);
            this.usageData.collections[collectionName] = {
                count: 0,
                documents: [],
                bytes: 0
            };
        }
    }

    // Update collection data from snapshot
    updateCollectionData(collectionName, snapshot) {
        const documents = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                data: data,
                size: this.calculateDocumentSize(data)
            };
        });

        const totalBytes = documents.reduce((sum, doc) => sum + doc.size, 0);
        
        this.usageData.collections[collectionName] = {
            count: snapshot.size,
            documents: documents,
            bytes: totalBytes,
            lastUpdated: new Date().toISOString()
        };
    }

    // Calculate document size in bytes
    calculateDocumentSize(data) {
        try {
            const jsonString = JSON.stringify(data);
            const baseSize = new Blob([jsonString]).size;
            
            // Add Firestore overhead (document ID, metadata, indexes)
            const overhead = Math.round(baseSize * 0.3); // 30% overhead estimate
            
            return baseSize + overhead;
        } catch (error) {
            console.error('Error calculating document size:', error);
            return 0;
        }
    }

    // Calculate total usage across all collections
    calculateTotalUsage() {
        let totalBytes = 0;
        
        Object.values(this.usageData.collections).forEach(collection => {
            totalBytes += collection.bytes;
        });
        
        // Add index overhead (roughly 10% of total data)
        const indexOverhead = Math.round(totalBytes * 0.1);
        totalBytes += indexOverhead;
        
        this.usageData.totalBytes = totalBytes;
        this.usageData.lastUpdated = new Date().toISOString();
    }

    // Get current usage data
    getUsageData() {
        const quota = 1073741824; // 1 GiB in bytes
        const percent = Math.min(100, Math.round((this.usageData.totalBytes / quota) * 100));
        
        return {
            ...this.usageData,
            quota,
            percent,
            formatted: {
                totalBytes: this.formatBytes(this.usageData.totalBytes),
                quota: this.formatBytes(quota),
                collections: this.getFormattedCollections()
            }
        };
    }

    // Get formatted collection breakdown
    getFormattedCollections() {
        const formatted = {};
        const totalBytes = this.usageData.totalBytes;
        
        Object.entries(this.usageData.collections).forEach(([name, data]) => {
            const percentage = totalBytes > 0 ? Math.round((data.bytes / totalBytes) * 100) : 0;
            formatted[name] = {
                count: data.count,
                bytes: data.bytes,
                formattedBytes: this.formatBytes(data.bytes),
                percentage,
                lastUpdated: data.lastUpdated
            };
        });
        
        return formatted;
    }

    // Format bytes to human readable format
    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Subscribe to usage updates
    subscribe(callback) {
        this.subscribers.add(callback);
        
        // Return unsubscribe function
        return () => {
            this.subscribers.delete(callback);
        };
    }

    // Notify all subscribers
    notifySubscribers() {
        const usageData = this.getUsageData();
        this.subscribers.forEach(callback => {
            try {
                callback(usageData);
            } catch (error) {
                console.error('Error in usage subscriber callback:', error);
            }
        });
    }

    // Get usage statistics
    getUsageStats() {
        const usage = this.getUsageData();
        const collections = usage.formatted.collections;
        
        return {
            totalDocuments: Object.values(collections).reduce((sum, col) => sum + col.count, 0),
            totalCollections: Object.keys(collections).length,
            largestCollection: Object.entries(collections).reduce((largest, [name, data]) => 
                data.bytes > largest.bytes ? { name, ...data } : largest, 
                { name: '', bytes: 0 }
            ),
            usageTrend: this.calculateUsageTrend(),
            alerts: this.checkUsageAlerts(usage)
        };
    }

    // Calculate usage trend (simple implementation)
    calculateUsageTrend() {
        // This could be enhanced with historical data
        const usage = this.getUsageData();
        
        if (usage.percent > 80) return 'high';
        if (usage.percent > 50) return 'medium';
        return 'low';
    }

    // Check for usage alerts
    checkUsageAlerts(usage) {
        const alerts = [];
        
        if (usage.percent > 90) {
            alerts.push({
                type: 'critical',
                message: 'Firestore usage is critical (>90%)',
                action: 'Consider cleaning up old data or upgrading plan'
            });
        } else if (usage.percent > 75) {
            alerts.push({
                type: 'warning',
                message: 'Firestore usage is high (>75%)',
                action: 'Monitor usage and consider optimization'
            });
        }
        
        // Check for large collections
        Object.entries(usage.formatted.collections).forEach(([name, data]) => {
            if (data.percentage > 50) {
                alerts.push({
                    type: 'info',
                    message: `Collection '${name}' uses ${data.percentage}% of total storage`,
                    action: 'Consider optimizing this collection'
                });
            }
        });
        
        return alerts;
    }

    // Manual refresh
    async refresh() {
        console.log('Manual refresh of Firestore usage data...');
        await this.fetchAllCollections();
    }

    // Cleanup
    destroy() {
        this.stopMonitoring();
        this.subscribers.clear();
    }
}

// Create singleton instance
const firestoreUsageMonitor = new FirestoreUsageMonitor();

// Auto-start monitoring when module is imported
firestoreUsageMonitor.startMonitoring();

export default firestoreUsageMonitor; 