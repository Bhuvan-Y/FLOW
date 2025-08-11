// Performance monitoring utility
export class PerformanceMonitor {
    constructor() {
        this.metrics = {
            memoryUsage: [],
            renderTimes: [],
            apiCalls: [],
            errors: []
        };
        this.isMonitoring = false;
        this.monitorInterval = null;
    }

    start() {
        if (this.isMonitoring) return;
        
        this.isMonitoring = true;
        console.log('Performance monitoring started');
        
        // Monitor memory usage every 30 seconds
        this.monitorInterval = setInterval(() => {
            this.checkMemoryUsage();
        }, 30000);
        
        // Monitor for long-running tasks
        this.monitorLongTasks();
        
        // Monitor for unhandled errors
        this.monitorErrors();
    }

    stop() {
        if (!this.isMonitoring) return;
        
        this.isMonitoring = false;
        if (this.monitorInterval) {
            clearInterval(this.monitorInterval);
            this.monitorInterval = null;
        }
        console.log('Performance monitoring stopped');
    }

    checkMemoryUsage() {
        if ('memory' in performance) {
            const memory = performance.memory;
            const usedMB = Math.round(memory.usedJSHeapSize / 1024 / 1024);
            const totalMB = Math.round(memory.totalJSHeapSize / 1024 / 1024);
            
            this.metrics.memoryUsage.push({
                timestamp: Date.now(),
                used: usedMB,
                total: totalMB
            });
            
            // Keep only last 100 entries
            if (this.metrics.memoryUsage.length > 100) {
                this.metrics.memoryUsage.shift();
            }
            
            // Warn if memory usage is high
            if (usedMB > 100) {
                console.warn(`High memory usage detected: ${usedMB}MB / ${totalMB}MB`);
                this.cleanupMemory();
            }
        }
    }

    monitorLongTasks() {
        if ('PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.duration > 50) { // Tasks longer than 50ms
                        console.warn('Long task detected:', entry);
                        this.metrics.renderTimes.push({
                            timestamp: Date.now(),
                            duration: entry.duration,
                            name: entry.name
                        });
                    }
                }
            });
            
            observer.observe({ entryTypes: ['longtask'] });
        }
    }

    monitorErrors() {
        window.addEventListener('error', (event) => {
            this.metrics.errors.push({
                timestamp: Date.now(),
                message: event.message,
                filename: event.filename,
                lineno: event.lineno
            });
            
            // Keep only last 50 errors
            if (this.metrics.errors.length > 50) {
                this.metrics.errors.shift();
            }
        });
    }

    cleanupMemory() {
        // Clear any cached data older than 10 minutes
        const now = Date.now();
        const keys = Object.keys(localStorage);
        
        keys.forEach(key => {
            if (key.includes('_cache')) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    if (data.timestamp && (now - data.timestamp > 10 * 60 * 1000)) {
                        localStorage.removeItem(key);
                        console.log('Cleared old cache:', key);
                    }
                } catch (e) {
                    // If parsing fails, remove the item
                    localStorage.removeItem(key);
                }
            }
        });
        
        // Force garbage collection if available
        if (window.gc) {
            window.gc();
        }
    }

    getMetrics() {
        return this.metrics;
    }

    logMetrics() {
        console.log('Performance Metrics:', this.metrics);
    }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Start monitoring when the page loads
if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
        // Start monitoring after a short delay
        setTimeout(() => {
            performanceMonitor.start();
        }, 2000);
    });
    
    // Stop monitoring when page unloads
    window.addEventListener('beforeunload', () => {
        performanceMonitor.stop();
    });
} 