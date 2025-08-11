import { h } from 'preact';
import { useState, useEffect } from 'preact/hooks';
import firestoreUsageMonitor from '../../services/firestoreUsage.js';

const FirestoreUsageDisplay = ({ compact = false, showDetails = true }) => {
    const [usageData, setUsageData] = useState(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [lastUpdate, setLastUpdate] = useState(null);

    useEffect(() => {
        // Subscribe to real-time usage updates
        const unsubscribe = firestoreUsageMonitor.subscribe((data) => {
            setUsageData(data);
            setLastUpdate(new Date());
        });

        // Get initial data
        const initialData = firestoreUsageMonitor.getUsageData();
        setUsageData(initialData);
        setLastUpdate(new Date());

        return () => {
            unsubscribe();
        };
    }, []);

    if (!usageData) {
        return (
            <div className="p-4 rounded-xl bg-white/[0.05] border border-white/[0.08]">
                <div className="animate-pulse">
                    <div className="h-4 bg-white/[0.1] rounded mb-2"></div>
                    <div className="h-2 bg-white/[0.1] rounded"></div>
                </div>
            </div>
        );
    }

    const getUsageColor = (percent) => {
        if (percent > 90) return 'text-red-400';
        if (percent > 75) return 'text-amber-400';
        if (percent > 50) return 'text-blue-400';
        return 'text-emerald-400';
    };

    const getProgressColor = (percent) => {
        if (percent > 90) return 'from-red-500 to-red-600';
        if (percent > 75) return 'from-amber-500 to-amber-600';
        if (percent > 50) return 'from-blue-500 to-blue-600';
        return 'from-emerald-500 to-emerald-600';
    };

    const formatTimeAgo = (dateString) => {
        if (!dateString) return 'Just now';
        
        const now = new Date();
        const date = new Date(dateString);
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        
        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        
        const diffHours = Math.floor(diffMins / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    };

    return (
        <div className="space-y-4">
            {/* Main Usage Card */}
            <div className="p-4 lg:p-6 rounded-xl bg-white/[0.05] border border-white/[0.08] hover:bg-white/[0.08] transition-all duration-300">
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
                            <svg className="w-5 h-5 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10a2 2 0 002 2h12a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                            </svg>
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-white">Firestore Usage</h3>
                            <p className="text-sm text-gray-400">Real-time database storage</p>
                        </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                            <span className="text-xs text-gray-400">Live</span>
                        </div>
                        <button
                            onClick={() => firestoreUsageMonitor.refresh()}
                            className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] transition-colors"
                            title="Refresh usage data"
                        >
                            <svg className="w-4 h-4 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Usage Progress */}
                <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-300">Storage Used</span>
                        <span className={`text-sm font-bold ${getUsageColor(usageData.percent)}`}>
                            {usageData.formatted.totalBytes} / {usageData.formatted.quota}
                        </span>
                    </div>
                    <div className="w-full h-3 bg-white/[0.08] rounded-full overflow-hidden">
                        <div 
                            className={`h-full bg-gradient-to-r ${getProgressColor(usageData.percent)} rounded-full transition-all duration-500 ease-out`}
                            style={`width: ${usageData.percent}%`}
                        ></div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-400">
                            {usageData.percent}% of quota used
                        </span>
                        <span className="text-xs text-gray-400">
                            Updated {formatTimeAgo(usageData.lastUpdated)}
                        </span>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                        <div className="text-lg font-bold text-white">
                            {Object.keys(usageData.formatted.collections).length}
                        </div>
                        <div className="text-xs text-gray-400">Collections</div>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                        <div className="text-lg font-bold text-white">
                            {Object.values(usageData.formatted.collections).reduce((sum, col) => sum + col.count, 0)}
                        </div>
                        <div className="text-xs text-gray-400">Documents</div>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-white/[0.03] border border-white/[0.05]">
                        <div className="text-lg font-bold text-emerald-400">
                            {firestoreUsageMonitor.getUsageStats().usageTrend}
                        </div>
                        <div className="text-xs text-gray-400">Trend</div>
                    </div>
                </div>

                {/* Expand/Collapse Details */}
                {showDetails && (
                    <div className="mt-4">
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="w-full flex items-center justify-between p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] transition-colors"
                        >
                            <span className="text-sm font-medium text-gray-300">Collection Details</span>
                            <svg 
                                className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                                xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>

            {/* Collection Details */}
            {showDetails && isExpanded && (
                <div className="space-y-3">
                    {Object.entries(usageData.formatted.collections).map(([name, data]) => (
                        <div key={name} className="p-4 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
                                        <span className="text-xs font-bold text-white uppercase">
                                            {name.charAt(0)}
                                        </span>
                                    </div>
                                    <div>
                                        <h4 className="text-sm font-semibold text-white capitalize">{name}</h4>
                                        <p className="text-xs text-gray-400">{data.count} documents</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold text-white">{data.formattedBytes}</div>
                                    <div className="text-xs text-gray-400">{data.percentage}% of total</div>
                                </div>
                            </div>
                            
                            {/* Collection Progress */}
                            <div className="w-full h-2 bg-white/[0.05] rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                                    style={`width: ${data.percentage}%`}
                                ></div>
                            </div>
                            
                            <div className="flex items-center justify-between mt-2">
                                <span className="text-xs text-gray-400">
                                    Last updated: {formatTimeAgo(data.lastUpdated)}
                                </span>
                                <span className="text-xs text-gray-400">
                                    {data.count} docs
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Usage Alerts */}
            {firestoreUsageMonitor.getUsageStats().alerts.length > 0 && (
                <div className="space-y-2">
                    {firestoreUsageMonitor.getUsageStats().alerts.map((alert, index) => (
                        <div 
                            key={index}
                            className={`p-3 rounded-lg border ${
                                alert.type === 'critical' ? 'bg-red-500/10 border-red-500/20' :
                                alert.type === 'warning' ? 'bg-amber-500/10 border-amber-500/20' :
                                'bg-blue-500/10 border-blue-500/20'
                            }`}
                        >
                            <div className="flex items-start gap-3">
                                <div className={`p-1.5 rounded-lg ${
                                    alert.type === 'critical' ? 'bg-red-500/20' :
                                    alert.type === 'warning' ? 'bg-amber-500/20' :
                                    'bg-blue-500/20'
                                }`}>
                                    <svg className={`w-4 h-4 ${
                                        alert.type === 'critical' ? 'text-red-400' :
                                        alert.type === 'warning' ? 'text-amber-400' :
                                        'text-blue-400'
                                    }`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <div className="flex-1">
                                    <p className={`text-sm font-medium ${
                                        alert.type === 'critical' ? 'text-red-400' :
                                        alert.type === 'warning' ? 'text-amber-400' :
                                        'text-blue-400'
                                    }`}>
                                        {alert.message}
                                    </p>
                                    <p className="text-xs text-gray-400 mt-1">{alert.action}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FirestoreUsageDisplay; 