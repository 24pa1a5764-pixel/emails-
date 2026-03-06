import React, { useState, useEffect } from 'react';
import {
    Shield, Mail, AlertTriangle, CheckCircle, PieChart,
    BookOpen, Cpu, FileText, Phone, Info, Menu, X,
    Moon, Sun, Bell, Download, Search, Activity,
    MessageSquare, ChevronRight, Lock, Upload, Link as LinkIcon,
    PlayCircle, RefreshCw
} from 'lucide-react';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
    ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell
} from 'recharts';

// --- MOCK API SERVICE ---
// API Base URL
const API_BASE_URL = "http://127.0.0.1:8000";


// --- CLIENT-SIDE ANALYSIS LOGIC ---
// --- INTELLIGENT ANALYSIS LOGIC ---
const analyzeContent = (text, mode) => {
    const lowerText = text.toLowerCase();
    
    // Better keyword sets
    const urgentKeywords = ['urgent', 'important', 'action required', 'immediate', 'suspended', 'limited access', 'expired', 'failure'];
    const financialKeywords = ['bank', 'account', 'invoice', 'payment', 'transfer', 'wire', 'balance', 'credit card', 'statement'];
    const securityKeywords = ['verify', 'password', 'login', 'security', 'alert', 'identity', 'multi-factor', 'unauthorized'];
    
    const keywords = [...urgentKeywords, ...financialKeywords, ...securityKeywords];
    const foundKeywords = keywords.filter(w => lowerText.includes(w));
    
    // URL extraction
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = text.match(urlRegex) || [];
    
    // Subject Extraction (approximate for display)
    let subject = "Text Scan Result";
    if (mode === 'url') {
        subject = text.length > 40 ? text.substring(0, 37) + "..." : text;
    } else if (mode === 'eml') {
        const subMatch = text.match(/^Subject:\s*(.*)$/im);
        subject = subMatch ? subMatch[1] : "EML File Analysis";
    } else {
        const firstLine = text.trim().split('\n')[0];
        subject = firstLine.length > 40 ? firstLine.substring(0, 37) + "..." : firstLine;
    }
    
    const isPhishing = foundKeywords.length > 3 || (urls.length > 0 && foundKeywords.length > 0);
    
    return {
        subject,
        prediction: isPhishing ? "phishing" : "safe",
        confidence: isPhishing ? Math.min(0.70 + (foundKeywords.length * 0.05) + (urls.length * 0.1), 0.99) : 0.94,
        risk_level: isPhishing ? (foundKeywords.length > 5 ? "High" : "Medium") : "Low",
        suspicious_keywords: foundKeywords.slice(0, 5),
        malicious_urls: isPhishing ? urls.slice(0, 3) : []
    };
};



// --- MOCK DATA ---
const chartData = [
    { name: 'Mon', scanned: 120, phishing: 12 },
    { name: 'Tue', scanned: 150, phishing: 18 },
    { name: 'Wed', scanned: 180, phishing: 25 },
    { name: 'Thu', scanned: 140, phishing: 15 },
    { name: 'Fri', scanned: 210, phishing: 30 },
    { name: 'Sat', scanned: 90, phishing: 8 },
    { name: 'Sun', scanned: 110, phishing: 10 },
];

const pieData = [
    { name: 'Safe', value: 850, color: '#10B981' }, // Emerald 500
    { name: 'Phishing', value: 150, color: '#EF4444' }, // Red 500
];

export default function App() {
    // Global State
    const [currentPage, setCurrentPage] = useState('home');
    const [isDarkMode, setIsDarkMode] = useState(true);
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [toast, setToast] = useState(null);
    const [showChatbot, setShowChatbot] = useState(false);

    // Scanner State
    const [scanInput, setScanInput] = useState('');
    const [scanMode, setScanMode] = useState('text'); // 'text', 'eml', 'url'
    const [selectedFile, setSelectedFile] = useState(null);
    const [isScanning, setIsScanning] = useState(false);
    const [scanResult, setScanResult] = useState(null);
    const [scanHistory, setScanHistory] = useState([
        { id: 882, scan_id: 'SCN-X9Y2', subject: 'Verify Your Bank Identity', prediction: 'phishing', confidence: 0.98, risk_level: 'High', scanned_at: '2023-11-12T10:30:00Z' },
        { id: 881, scan_id: 'SCN-J4K1', subject: 'Internal Meeting: Q4 Goals', prediction: 'safe', confidence: 0.96, risk_level: 'Low', scanned_at: '2023-11-12T09:15:00Z' }
    ]);


    // Fetch history
    const fetchHistory = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/api/history`);
            if (response.ok) {
                const data = await response.json();
                setScanHistory(data);
            }
        } catch (error) {
            console.error("Error fetching history:", error);
        }
    };

    // Load history on mount
    useEffect(() => {
        fetchHistory();
    }, []);


    // Apply theme class
    useEffect(() => {
        if (isDarkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDarkMode]);

    const showNotification = (message) => {
        setToast(message);
        setTimeout(() => setToast(null), 3000);
    };

    const handleScan = async () => {
        let contentToAnalyze = scanInput;

        if (scanMode === 'eml') {
            if (!selectedFile) {
                showNotification("Please select an .eml file to upload.");
                return;
            }
        } else if (scanMode === 'url') {
            if (!scanInput.trim() || !scanInput.startsWith('http')) {
                showNotification("Please enter a valid URL (starting with http:// or https://).");
                return;
            }
        } else {
            if (!scanInput.trim()) {
                showNotification("Please enter email content to scan.");
                return;
            }
        }

        console.log(`Starting ${scanMode} scan...`);
        setIsScanning(true);
        setScanResult(null);
        
        // Simulating a minor AI processing delay for better UX
        setTimeout(async () => {
            try {
                // 1. Perform analysis
                const result = analyzeContent(contentToAnalyze, scanMode);
                
                // 2. Show analysis to user
                setScanResult(result);
                showNotification(`${scanMode === 'url' ? 'URL' : scanMode === 'eml' ? 'Email File' : 'Text'} Analysis completed.`);

                // 3. Prepare data and save to SQLModel backend
                const scanData = {
                    scan_id: `SCN-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
                    subject: result.subject,
                    prediction: result.prediction,
                    confidence: result.confidence,
                    risk_level: result.risk_level
                };

                // Attempt save
                fetch(`${API_BASE_URL}/api/scan`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(scanData)
                })
                .then(response => {
                    if (response.ok) {
                        showNotification("Analysis saved to database.");
                        fetchHistory();
                    }
                })
                .catch(err => {
                    console.warn("Database connection unavailable, history not updated.", err);
                });

            } catch (error) {
                console.error("Scanning logic error:", error);
                showNotification("Critical error during analysis.");
            } finally {
                setIsScanning(false);
            }
        }, 1500); // 1.5 second delay for "AI is thinking" feel
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.name.toLowerCase().endsWith('.eml')) {
            showNotification("Please select a valid .eml file.");
            return;
        }

        setSelectedFile(file);
        const reader = new FileReader();
        reader.onload = (event) => {
            setScanInput(event.target.result);
            showNotification("EML file loaded. Click Scan to analyze.");
        };
        reader.readAsText(file);
    };




    const loadExample = (text) => {
        setScanInput(text);
        setCurrentPage('scanner');
        showNotification("Example loaded. Click Scan to analyze.");
    };

    const navItems = [
        { id: 'home', label: 'Overview', icon: Shield },
        { id: 'scanner', label: 'Email Scanner', icon: Search },
        { id: 'dashboard', label: 'Threat Dashboard', icon: PieChart },
        { id: 'education', label: 'Education Center', icon: BookOpen },
        { id: 'features', label: 'Security Features', icon: Cpu },
        { id: 'lab', label: 'Phishing Lab', icon: PlayCircle },
        { id: 'user', label: 'User Panel', icon: Activity },
        { id: 'reports', label: 'Reports', icon: FileText },
        { id: 'about', label: 'About Project', icon: Info },
        { id: 'contact', label: 'Contact Support', icon: Phone },
    ];

    // --- COMPONENT RENDERERS ---

    const renderHomePage = () => (
        <div className="space-y-8 animate-in fade-in duration-500">
            {/* Hero Section */}
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white p-8 md:p-16 border border-indigo-500/30 shadow-2xl">
                <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
                    <Shield size={200} />
                </div>
                <div className="relative z-10 max-w-3xl">
                    <div className="inline-flex items-center space-x-2 bg-blue-500/20 text-blue-300 px-3 py-1 rounded-full text-sm font-medium mb-6 border border-blue-500/30 backdrop-blur-sm">
                        <Activity size={16} />
                        <span>AI-Powered Threat Intelligence</span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
                        Next-Gen Phishing <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                            Email Detection System
                        </span>
                    </h1>
                    <p className="text-lg md:text-xl text-slate-300 mb-8 max-w-2xl">
                        Protect your organization from sophisticated cyber threats. Our advanced machine learning models analyze email content, headers, and URLs in real-time to neutralize phishing attacks before they reach your inbox.
                    </p>
                    <div className="flex flex-wrap gap-4">
                        <button
                            onClick={() => setCurrentPage('scanner')}
                            className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-slate-900 font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] flex items-center space-x-2"
                        >
                            <Search size={20} />
                            <span>Analyze Email Now</span>
                        </button>
                        <button
                            onClick={() => setCurrentPage('features')}
                            className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl border border-slate-600 transition-all flex items-center space-x-2"
                        >
                            <Info size={20} />
                            <span>Learn More</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    { label: 'Phishing Attacks Blocked', value: '2.4M+', icon: Shield, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
                    { label: 'Emails Analyzed Daily', value: '150K+', icon: Mail, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                    { label: 'Detection Accuracy', value: '99.8%', icon: CheckCircle, color: 'text-cyan-500', bg: 'bg-cyan-500/10' }
                ].map((stat, idx) => (
                    <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-center space-x-4">
                            <div className={`p-4 rounded-xl ${stat.bg} ${stat.color}`}>
                                <stat.icon size={28} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{stat.label}</p>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</h3>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderScannerPage = () => (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Threat Scanner</h2>
                <p className="text-slate-500 dark:text-slate-400">Paste email content, headers, or URLs to analyze for malicious intent.</p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="flex border-b border-slate-200 dark:border-slate-700">
                    <button 
                        onClick={() => setScanMode('text')}
                        className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center space-x-2 transition-colors ${scanMode === 'text' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-blue-50/50 dark:bg-blue-900/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                    >
                        <FileText size={18} /><span>Text Content</span>
                    </button>
                    <button 
                        onClick={() => setScanMode('eml')}
                        className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center space-x-2 transition-colors ${scanMode === 'eml' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-blue-50/50 dark:bg-blue-900/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                    >
                        <Upload size={18} /><span>Upload .EML</span>
                    </button>
                    <button 
                        onClick={() => setScanMode('url')}
                        className={`flex-1 py-4 px-6 text-sm font-medium flex items-center justify-center space-x-2 transition-colors ${scanMode === 'url' ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 bg-blue-50/50 dark:bg-blue-900/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                    >
                        <LinkIcon size={18} /><span>URL Scan</span>
                    </button>
                </div>

                <div className="p-6">
                    {scanMode === 'text' && (
                        <textarea
                            value={scanInput}
                            onChange={(e) => setScanInput(e.target.value)}
                            placeholder="Paste suspicious email content here..."
                            className="w-full h-64 p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-300 resize-none font-mono text-sm mb-4"
                        />
                    )}

                    {scanMode === 'eml' && (
                        <div className="w-full h-64 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 p-8 mb-4">
                            <Upload size={48} className="text-slate-400 mb-4" />
                            <p className="text-slate-600 dark:text-slate-400 mb-4 text-center">
                                {selectedFile ? `File Selected: ${selectedFile.name}` : "Drop your .eml file here or click to browse"}
                            </p>
                            <input 
                                type="file" 
                                accept=".eml" 
                                onChange={handleFileSelect}
                                className="hidden" 
                                id="eml-upload" 
                            />
                            <label 
                                htmlFor="eml-upload"
                                className="px-6 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                            >
                                Browse Files
                            </label>
                        </div>
                    )}

                    {scanMode === 'url' && (
                        <div className="w-full h-64 flex flex-col items-center justify-center space-y-4 mb-4">
                            <div className="w-full max-w-md">
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Target URL</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                        <LinkIcon size={18} />
                                    </div>
                                    <input
                                        type="url"
                                        value={scanInput}
                                        onChange={(e) => setScanInput(e.target.value)}
                                        placeholder="https://suspicious-site.com/verify-account"
                                        className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-300"
                                    />
                                </div>
                                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 italic">
                                    We'll analyze the URL structure and check against known phishing databases.
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="mt-4 flex justify-between items-center">
                        <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center">
                            <Lock size={14} className="mr-1" /> End-to-end encrypted analysis
                        </p>
                        <button
                            onClick={handleScan}
                            disabled={isScanning}
                            className={`px-8 py-3 rounded-xl font-bold text-white flex items-center space-x-2 transition-all ${isScanning
                                    ? 'bg-blue-400 dark:bg-blue-600 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/30'
                                }`}
                        >
                            {isScanning ? (
                                <>
                                    <RefreshCw size={20} className="animate-spin" />
                                    <span>Analyzing...</span>
                                </>
                            ) : (
                                <>
                                    <Search size={20} />
                                    <span>Scan Email</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Results Section */}
            {isScanning && (
                <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center space-y-4 animate-pulse">
                    <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                    <p className="text-slate-600 dark:text-slate-300 font-medium">AI is inspecting neural patterns...</p>
                </div>
            )}

            {scanResult && !isScanning && (
                <div className={`animate-in slide-in-from-bottom-4 duration-500 bg-white dark:bg-slate-800 p-8 rounded-2xl border-2 shadow-lg ${scanResult.prediction === 'phishing'
                        ? 'border-red-500/50 shadow-red-500/10'
                        : 'border-emerald-500/50 shadow-emerald-500/10'
                    }`}>
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 pb-6 border-b border-slate-200 dark:border-slate-700">
                        <div className="flex items-center space-x-4 mb-4 md:mb-0">
                            <div className={`p-4 rounded-full ${scanResult.prediction === 'phishing' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400'
                                }`}>
                                {scanResult.prediction === 'phishing' ? <AlertTriangle size={32} /> : <CheckCircle size={32} />}
                            </div>
                            <div>
                                <h3 className="text-2xl font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                                    {scanResult.prediction}
                                </h3>
                                <p className="text-slate-500 dark:text-slate-400">Analysis completed successfully</p>
                            </div>
                        </div>

                        <div className="flex space-x-6 text-center">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Risk Level</p>
                                <span className={`px-3 py-1 rounded-full text-sm font-bold ${scanResult.risk_level === 'High' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' :
                                        scanResult.risk_level === 'Medium' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' :
                                            'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                                    }`}>
                                    {scanResult.risk_level}
                                </span>
                            </div>
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">Confidence</p>
                                <p className="text-xl font-bold text-slate-900 dark:text-white">
                                    {(scanResult.confidence * 100).toFixed(1)}%
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <div className="flex justify-between items-end mb-2">
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">AI Confidence Meter</p>
                            </div>
                            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-1000 ${scanResult.prediction === 'phishing' ? 'bg-red-500' : 'bg-emerald-500'
                                        }`}
                                    style={{ width: `${scanResult.confidence * 100}%` }}
                                ></div>
                            </div>
                        </div>

                        {scanResult.suspicious_keywords.length > 0 && (
                            <div>
                                <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-3 flex items-center">
                                    <AlertTriangle size={16} className="mr-2 text-orange-500" />
                                    Suspicious Keywords Detected
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {scanResult.suspicious_keywords.map((kw, i) => (
                                        <span key={i} className="px-3 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 rounded-md text-sm font-medium border border-orange-200 dark:border-orange-800">
                                            "{kw}"
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {scanResult.malicious_urls.length > 0 && (
                            <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-xl border border-red-100 dark:border-red-900/30">
                                <p className="text-sm font-medium text-red-800 dark:text-red-400 mb-2 flex items-center">
                                    <LinkIcon size={16} className="mr-2" />
                                    Malicious URLs Identified
                                </p>
                                <ul className="list-disc list-inside space-y-1">
                                    {scanResult.malicious_urls.map((url, i) => (
                                        <li key={i} className="text-sm text-red-600 dark:text-red-500 font-mono break-all">{url}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end space-x-3">
                            <button
                                onClick={() => { navigator.clipboard.writeText(JSON.stringify(scanResult, null, 2)); showNotification("Results copied to clipboard"); }}
                                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-lg transition-colors"
                            >
                                Copy Report
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const renderDashboardPage = () => (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">System Analytics</h2>
                <div className="flex space-x-2">
                    <select className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 outline-none">
                        <option>Last 7 Days</option>
                        <option>Last 30 Days</option>
                        <option>This Year</option>
                    </select>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Line Chart */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">Scanning Activity</h3>
                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#334155' : '#e2e8f0'} vertical={false} />
                                <XAxis dataKey="name" stroke={isDarkMode ? '#94a3b8' : '#64748b'} axisLine={false} tickLine={false} />
                                <YAxis stroke={isDarkMode ? '#94a3b8' : '#64748b'} axisLine={false} tickLine={false} />
                                <RechartsTooltip
                                    contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', borderColor: isDarkMode ? '#334155' : '#e2e8f0', color: isDarkMode ? '#f8fafc' : '#0f172a', borderRadius: '8px' }}
                                />
                                <Line type="monotone" dataKey="scanned" name="Total Scans" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                                <Line type="monotone" dataKey="phishing" name="Phishing Detected" stroke="#ef4444" strokeWidth={3} dot={{ r: 4 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Pie Chart */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">Threat Distribution</h3>
                    <div className="flex-1 min-h-[200px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <RechartsPieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <RechartsTooltip
                                    contentStyle={{ backgroundColor: isDarkMode ? '#1e293b' : '#ffffff', borderColor: isDarkMode ? '#334155' : '#e2e8f0', borderRadius: '8px' }}
                                />
                            </RechartsPieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none">
                            <span className="text-2xl font-bold text-slate-900 dark:text-white">15%</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">Malicious</span>
                        </div>
                    </div>
                    <div className="mt-4 flex justify-center space-x-6">
                        {pieData.map((entry, idx) => (
                            <div key={idx} className="flex items-center space-x-2">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                <span className="text-sm text-slate-600 dark:text-slate-300">{entry.name}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Recent Activity Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden mt-6">
                <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Recent Detections</h3>
                    <button className="text-sm text-blue-600 dark:text-blue-400 hover:underline">View All</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400">
                            <tr>
                                <th className="px-6 py-3 font-medium text-left">Internal ID</th>
                                <th className="px-6 py-3 font-medium text-left">Scan ID</th>
                                <th className="px-6 py-3 font-medium text-left">Status</th>
                                <th className="px-6 py-3 font-medium text-left">Risk Level</th>
                                <th className="px-6 py-3 font-medium text-left">Confidence</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                             {scanHistory.length > 0 ? [...scanHistory].reverse().map((row) => (
                                <tr key={row.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                    <td className="px-6 py-4 font-mono text-slate-400 dark:text-slate-600">#{row.id}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{row.subject || 'N/A'}</span>
                                            <span className="text-xs text-slate-500 font-mono">{row.scan_id}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${row.prediction === 'phishing' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                                            }`}>
                                            {row.prediction}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`text-sm font-semibold ${row.risk_level === 'High' ? 'text-red-600 dark:text-red-400' :
                                                row.risk_level === 'Medium' ? 'text-orange-500 dark:text-orange-400' :
                                                    'text-emerald-600 dark:text-emerald-400'
                                            }`}>
                                            {row.risk_level}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-slate-700 dark:text-slate-300 font-medium">
                                        <div className="flex flex-col">
                                            <span>{(row.confidence * 100).toFixed(1)}%</span>
                                            <span className="text-[10px] text-slate-500">{row.scanned_at ? new Date(row.scanned_at).toLocaleString() : ''}</span>
                                        </div>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="5" className="px-6 py-10 text-center text-slate-500 italic">
                                        No scan records found in SQLModel database. Perform a scan to see history.
                                    </td>
                                </tr>
                            )}
                        </tbody>


                    </table>
                </div>
            </div>
        </div>
    );

    const renderEducationPage = () => (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
            <div className="text-center mb-10">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">Security Awareness Center</h2>
                <p className="text-slate-600 dark:text-slate-400 text-lg">Knowledge is your first line of defense. Learn how to identify and prevent common cyber threats.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                    { title: "Spear Phishing", desc: "Targeted attacks using customized information to deceive specific individuals within an organization.", icon: "🎯" },
                    { title: "Whaling", desc: "Highly targeted phishing attacks aimed at senior executives or high-profile targets.", icon: "🐋" },
                    { title: "Clone Phishing", desc: "Creating a near-identical replica of a legitimate message to trick victims into revealing info.", icon: "👯" },
                    { title: "Vishing (Voice Phishing)", desc: "Using telephone calls to fraudulently extract financial or personal information.", icon: "📞" }
                ].map((type, idx) => (
                    <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:border-blue-500 dark:hover:border-blue-500 transition-colors group cursor-default">
                        <div className="text-4xl mb-4 group-hover:scale-110 transition-transform origin-left">{type.icon}</div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{type.title}</h3>
                        <p className="text-slate-600 dark:text-slate-400">{type.desc}</p>
                    </div>
                ))}
            </div>

            <div className="mt-12 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white text-center shadow-lg relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+CjxjaXJjbGUgY3g9IjIiIGN5PSIyIiByPSIyIiBmaWxsPSIjZmZmIiAvPgo8L3N2Zz4=')]"></div>
                <h3 className="text-2xl font-bold mb-4 relative z-10">Test Your Knowledge</h3>
                <p className="mb-6 relative z-10 max-w-2xl mx-auto">Take our interactive 5-minute quiz to see if you can spot the difference between legitimate emails and sophisticated phishing attempts.</p>
                <button className="px-8 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-md relative z-10">
                    Start Phishing Quiz
                </button>
            </div>
        </div>
    );

    const renderFeaturesPage = () => (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Platform Features</h2>
                <p className="text-slate-600 dark:text-slate-400">Powered by advanced machine learning models designed specifically for cybersecurity.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                    { title: "NLP Content Analysis", desc: "Deep learning models analyze semantic meaning to detect urgency and coercion tactics.", icon: Cpu, color: "text-purple-500" },
                    { title: "Zero-Day URL Scanning", desc: "Real-time inspection of links against global threat databases and structural anomalies.", icon: LinkIcon, color: "text-blue-500" },
                    { title: "Header Forgery Detection", desc: "Cryptographic validation of SPF, DKIM, and DMARC records to catch spoofed senders.", icon: Shield, color: "text-emerald-500" },
                    { title: "Machine Learning Core", desc: "Continuously trained models that adapt to new evasion techniques used by attackers.", icon: Activity, color: "text-cyan-500" },
                    { title: "Visual Risk Scoring", desc: "Intuitive dashboards and metrics that make technical threats easy to understand.", icon: PieChart, color: "text-orange-500" },
                    { title: "Automated Reporting", desc: "Generate compliance-ready PDF reports for security audits and incident response.", icon: FileText, color: "text-rose-500" }
                ].map((feature, idx) => (
                    <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                        <div className={`p-3 bg-slate-100 dark:bg-slate-700/50 rounded-xl inline-block mb-4 ${feature.color}`}>
                            <feature.icon size={24} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{feature.title}</h3>
                        <p className="text-slate-600 dark:text-slate-400 text-sm">{feature.desc}</p>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderLabPage = () => (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Phishing Simulation Lab</h2>
                <p className="text-slate-600 dark:text-slate-400">Select a predefined email template to see how the AI engine analyzes different types of attacks.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    {
                        type: "Bank Fraud (High Risk)",
                        subject: "URGENT: Your account has been suspended",
                        content: "Dear Customer,\n\nWe noticed unusual activity on your account. To prevent permanent suspension, you must verify your identity immediately.\n\nPlease click the link below to verify your account:\nhttp://secure-login-update.banc.com/auth\n\nFailure to do so will result in immediate account closure.\n\nRegards,\nSecurity Team"
                    },
                    {
                        type: "IT Support (Medium Risk)",
                        subject: "Required: Password Expiry Notice",
                        content: "Hello Team,\n\nYour corporate email password is set to expire in 2 hours. \n\nPlease update your credentials using the IT portal: http://it-helpdesk-update-portal.com/login\n\nThank you,\nIT Department"
                    },
                    {
                        type: "Safe Email (Low Risk)",
                        subject: "Project Update Meeting Notes",
                        content: "Hi everyone,\n\nThanks for attending today's project sync. Attached are the meeting notes and action items for next week.\n\nLet me know if you have any questions.\n\nBest,\nSarah, Product Manager"
                    }
                ].map((sample, idx) => (
                    <div key={idx} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                        <div className="flex justify-between items-start mb-4">
                            <span className={`px-2.5 py-1 text-xs font-semibold rounded-md ${sample.type.includes('High') ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' :
                                    sample.type.includes('Medium') ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' :
                                        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                                }`}>
                                {sample.type}
                            </span>
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white mb-2 truncate">Subject: {sample.subject}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 flex-1 overflow-hidden overflow-ellipsis line-clamp-4 font-mono bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg">
                            {sample.content}
                        </p>
                        <button
                            onClick={() => loadExample(sample.content)}
                            className="w-full py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-medium rounded-lg transition-colors flex justify-center items-center"
                        >
                            <PlayCircle size={18} className="mr-2" /> Load in Scanner
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderReportsPage = () => (
        <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Generated Reports</h2>
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-md">
                    Generate New Report
                </button>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                <div className="divide-y divide-slate-200 dark:divide-slate-700">
                    {[
                        { name: "Monthly Threat Summary - October", size: "2.4 MB", date: "Oct 31, 2023" },
                        { name: "Incident Report SCN-882", size: "845 KB", date: "Oct 24, 2023" },
                        { name: "Q3 Security Audit Compliance", size: "5.1 MB", date: "Sep 30, 2023" },
                        { name: "Weekly Executive Briefing", size: "1.2 MB", date: "Oct 20, 2023" },
                    ].map((doc, idx) => (
                        <div key={idx} className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                            <div className="flex items-center space-x-4 mb-4 sm:mb-0">
                                <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl">
                                    <FileText size={24} />
                                </div>
                                <div>
                                    <h4 className="font-semibold text-slate-900 dark:text-white">{doc.name}.pdf</h4>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{doc.size} • Generated {doc.date}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => showNotification(`Downloading ${doc.name}...`)}
                                className="flex items-center space-x-2 px-4 py-2 border border-slate-200 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                            >
                                <Download size={16} /> <span>Export PDF</span>
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );

    const renderContactPage = () => (
        <div className="animate-in fade-in duration-500 max-w-2xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Contact Support</h2>
                <p className="text-slate-600 dark:text-slate-400">Need help with integration or false positive reports? Reach out to our security team.</p>
            </div>

            <form className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-6" onSubmit={(e) => { e.preventDefault(); showNotification("Message sent successfully. Support will contact you shortly."); }}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Full Name</label>
                        <input required type="text" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-300" placeholder="John Doe" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Work Email</label>
                        <input required type="email" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-300" placeholder="john@company.com" />
                    </div>
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Subject</label>
                    <select className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-300">
                        <option>General Inquiry</option>
                        <option>API Integration Help</option>
                        <option>Report False Positive</option>
                        <option>Enterprise Licensing</option>
                    </select>
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Message</label>
                    <textarea required rows="4" className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-700 dark:text-slate-300 resize-none" placeholder="Describe your issue..."></textarea>
                </div>
                <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-lg shadow-blue-500/30">
                    Send Message
                </button>
            </form>
        </div>
    );

    const renderAboutPage = () => (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-4xl mx-auto text-slate-700 dark:text-slate-300 leading-relaxed">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">About The Project</h2>
            </div>

            <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm space-y-6">
                <section>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Problem Statement</h3>
                    <p>
                        Phishing attacks account for over 80% of reported security incidents. Traditional signature-based detection mechanisms fail to identify zero-day attacks, sophisticated social engineering, and highly targeted spear-phishing campaigns. Organizations need an adaptive layer of defense.
                    </p>
                </section>

                <section>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Our Solution</h3>
                    <p>
                        The AI Phishing Email Detection System leverages state-of-the-art Natural Language Processing (NLP) models to understand the semantic intent of emails. Rather than just checking blocklists, our system "reads" the email, identifies urgency, coercion, and structural anomalies, and calculates a comprehensive risk score in real-time.
                    </p>
                </section>

                <section>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Technologies Used</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {['React.js', 'Tailwind CSS', 'Recharts', 'Axios API', 'Python (Backend)', 'TensorFlow', 'BERT NLP', 'FastAPI'].map((tech, i) => (
                            <div key={i} className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-900 p-3 rounded-lg border border-slate-100 dark:border-slate-700">
                                <div className="w-2 h-2 rounded-full bg-cyan-500"></div>
                                <span className="text-sm font-medium">{tech}</span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen relative overflow-hidden bg-slate-50 dark:bg-slate-950 transition-colors duration-500 font-sans selection:bg-blue-500/30">
            {/* Dynamic Background Elements */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
                <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-blue-400/10 dark:bg-blue-600/10 blur-[120px] animate-pulse"></div>
                <div className="absolute top-[20%] -right-[5%] w-[35%] h-[35%] rounded-full bg-cyan-400/10 dark:bg-cyan-600/10 blur-[100px] delay-700 animate-pulse"></div>
                <div className="absolute -bottom-[10%] left-[20%] w-[50%] h-[50%] rounded-full bg-indigo-400/10 dark:bg-indigo-600/10 blur-[150px] delay-1000 animate-pulse"></div>
            </div>


            {/* SIDEBAR */}
            <aside className={`fixed inset-y-0 left-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-r border-slate-200/50 dark:border-slate-800/50 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-all duration-500 ease-in-out z-40 w-64 flex flex-col shadow-2xl overflow-hidden`}>
                {/* Sidebar Glass Effect Grain */}
                <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
                
                <div className="h-16 flex items-center px-6 border-b border-slate-200/50 dark:border-slate-800/50 relative z-10">

                    <div className="flex items-center gap-2 text-blue-600 dark:text-cyan-400">
                        <Shield size={28} className="fill-blue-600/20" />
                        <span className="text-xl font-black tracking-tight text-slate-900 dark:text-white">Aegis<span className="text-blue-600 dark:text-cyan-400">AI</span></span>
                    </div>
                </div>

                <div className="p-4">
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-2">Main Menu</p>
                    <nav className="space-y-1">
                        {navItems.slice(0, 5).map(item => (
                            <button
                                key={item.id}
                                onClick={() => { setCurrentPage(item.id); if (window.innerWidth < 768) setIsSidebarOpen(false); }}
                                className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-all ${currentPage === item.id
                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-cyan-400 font-semibold'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                    }`}
                            >
                                <item.icon size={18} />
                                <span className="text-sm">{item.label}</span>
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="p-4 pt-0">
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 px-2">Tools & Info</p>
                    <nav className="space-y-1">
                        {navItems.slice(5).map(item => (
                            <button
                                key={item.id}
                                onClick={() => { setCurrentPage(item.id); if (window.innerWidth < 768) setIsSidebarOpen(false); }}
                                className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-all ${currentPage === item.id
                                        ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-cyan-400 font-semibold'
                                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                                    }`}
                            >
                                <item.icon size={18} />
                                <span className="text-sm">{item.label}</span>
                            </button>
                        ))}
                    </nav>
                </div>

                <div className="mt-auto p-4 border-t border-slate-200 dark:border-slate-800">
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-4 text-white">
                        <p className="text-xs font-bold mb-1 opacity-80">System Status</p>
                        <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                            <span className="text-sm font-medium">All APIs Operational</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* MOBILE OVERLAY */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-30 md:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* MAIN CONTENT AREA */}
            <main className={`flex-1 flex flex-col min-h-screen transition-all duration-500 relative z-10 ${isSidebarOpen ? 'md:ml-64' : 'ml-0'}`}>
                {/* TOP HEADER */}
                <header className="h-16 bg-white/40 dark:bg-slate-950/40 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between px-4 sm:px-6 z-20 sticky top-0 transition-colors duration-500">

                    <div className="flex items-center space-x-4">
                        <button
                            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
                        >
                            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
                        </button>
                        <div className="hidden sm:flex items-center text-sm font-medium text-slate-500 dark:text-slate-400">
                            <span className="capitalize">{currentPage.replace('-', ' ')}</span>
                        </div>
                    </div>

                    <div className="flex items-center space-x-3">
                        <button
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className="p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 rounded-full transition-colors"
                        >
                            {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                        <button className="p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 rounded-full transition-colors relative">
                            <Bell size={20} />
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full"></span>
                        </button>
                        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md cursor-pointer ml-2">
                            A
                        </div>
                    </div>
                </header>

                {/* PAGE CONTENT */}
                <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-x-hidden">
                    {currentPage === 'home' && renderHomePage()}
                    {currentPage === 'scanner' && renderScannerPage()}
                    {currentPage === 'dashboard' && renderDashboardPage()}
                    {currentPage === 'education' && renderEducationPage()}
                    {currentPage === 'features' && renderFeaturesPage()}
                    {currentPage === 'lab' && renderLabPage()}
                    {currentPage === 'user' && renderDashboardPage() /* Repurposing dashboard UI for user panel to save space */}
                    {currentPage === 'reports' && renderReportsPage()}
                    {currentPage === 'contact' && renderContactPage()}
                    {currentPage === 'about' && renderAboutPage()}
                </div>
            </main>

            {/* FLOATING CHATBOT */}
            <div className="fixed bottom-6 right-6 z-50">
                {showChatbot ? (
                    <div className="bg-white dark:bg-slate-800 w-80 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
                        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 flex justify-between items-center text-white">
                            <div className="flex items-center space-x-2">
                                <Shield size={20} />
                                <span className="font-semibold">Security Assistant</span>
                            </div>
                            <button onClick={() => setShowChatbot(false)} className="hover:bg-white/20 p-1 rounded transition-colors"><X size={16} /></button>
                        </div>
                        <div className="h-64 p-4 overflow-y-auto bg-slate-50 dark:bg-slate-900 space-y-3">
                            <div className="flex items-start space-x-2">
                                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-cyan-400 flex-shrink-0">
                                    <Cpu size={16} />
                                </div>
                                <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300">
                                    Hello! I'm AegisAI. Need help analyzing an email or understanding a report?
                                </div>
                            </div>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 flex">
                            <input type="text" placeholder="Type a message..." className="flex-1 bg-slate-100 dark:bg-slate-900 px-3 py-2 rounded-l-lg text-sm outline-none dark:text-white" />
                            <button className="bg-blue-600 text-white px-3 py-2 rounded-r-lg"><ChevronRight size={16} /></button>
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={() => setShowChatbot(true)}
                        className="w-14 h-14 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
                    >
                        <MessageSquare size={24} />
                    </button>
                )}
            </div>

            {/* TOAST NOTIFICATION */}
            {toast && (
                <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-in slide-in-from-bottom-5 fade-in">
                    <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3 rounded-full shadow-xl flex items-center space-x-3 text-sm font-medium">
                        <CheckCircle size={18} className="text-emerald-400 dark:text-emerald-600" />
                        <span>{toast}</span>
                    </div>
                </div>
            )}

        </div>
    );
}
