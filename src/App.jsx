import React, { useState, useEffect, useRef } from 'react';
import './App.css'; // Import your CSS styles

// Custom Icon Components
const Printer = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
  </svg>
);

const RefreshCw = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const SkipForward = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7M13 5l7 7-7 7" />
  </svg>
);

const Hash = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
  </svg>
);

const RotateCcw = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10a7 7 0 0114 0v4M5 10v4h4m10 6v-2a7 7 0 00-14 0v2" />
  </svg>
);

const Monitor = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const Users = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
  </svg>
);

const Loader2 = ({ className }) => (
  <svg className={`${className} animate-spin`} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

// API Configuration
const API_URL = 'https://688d806da459d5566b127728.mockapi.io/v1/Queue';

// Main App Component
const App = () => {
  const [counters, setCounters] = useState([
    { 
      id: 1, 
      name: 'Counter 1', 
      currentServing: null,
      queue: [],
      lastNumber: 0,
      servedNumbers: []
    }
  ]);
  const [view, setView] = useState('admin'); // 'admin' or 'customer'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [queueId, setQueueId] = useState(null);

  // Polling interval for customer view
  const pollingInterval = useRef(null);

  // Load data from API on mount
  useEffect(() => {
    loadQueueData();
    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
      }
    };
  }, []);

  // Set up polling when in customer view
  useEffect(() => {
    if (view === 'customer') {
      // Poll every 2 seconds in customer view
      pollingInterval.current = setInterval(() => {
        loadQueueData(true); // Silent load without showing loading state
      }, 2000);
    } else {
      // Clear polling when not in customer view
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
        pollingInterval.current = null;
      }
    }
    
    return () => {
      if (pollingInterval.current) {
        clearInterval(pollingInterval.current);
      }
    };
  }, [view]);

  // Load queue data from API
  const loadQueueData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(API_URL);
      const data = await response.json();
      
      if (data && data.length > 0) {
        // Get the first queue system
        const queueSystem = data[0];
        setQueueId(queueSystem.id);
        
        // Check if we have counters data
        if (queueSystem.counters && Array.isArray(queueSystem.counters) && queueSystem.counters.length > 0) {
          // Check if it's the old format (shared queue) that needs migration
          const firstCounter = queueSystem.counters[0];
          if (firstCounter && !firstCounter.hasOwnProperty('queue')) {
            // Migration from old shared queue to per-counter queues
            const migratedCounters = queueSystem.counters.map(counter => ({
              ...counter,
              queue: queueSystem.queue || [],
              lastNumber: queueSystem.lastNumber || 0,
              servedNumbers: queueSystem.servedNumbers || []
            }));
            setCounters(migratedCounters);
            // Save migrated data
            await saveQueueData(migratedCounters);
          } else {
            // Use existing counter data
            setCounters(queueSystem.counters);
          }
        } else {
          // No counters found, create default
          const defaultCounters = [{ 
            id: 1, 
            name: 'Counter 1', 
            currentServing: null,
            queue: [],
            lastNumber: 0,
            servedNumbers: []
          }];
          setCounters(defaultCounters);
          await saveQueueData(defaultCounters);
        }
      } else {
        // Create initial queue system if none exists
        await createInitialQueue();
      }
    } catch (err) {
      setError('Failed to load queue data. Please check your connection.');
      console.error('Error loading queue data:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Create initial queue system
  const createInitialQueue = async () => {
    try {
      const initialData = {
        counters: [{ 
          id: 1, 
          name: 'Counter 1', 
          currentServing: null,
          queue: [],
          lastNumber: 0,
          servedNumbers: []
        }]
      };
      
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(initialData)
      });
      
      const data = await response.json();
      setQueueId(data.id);
    } catch (err) {
      console.error('Error creating initial queue:', err);
    }
  };

  // Save queue data to API
  const saveQueueData = async (newCounters) => {
    if (!queueId) return;
    
    setSaving(true);
    try {
      const dataToSave = {
        counters: newCounters
      };
      
      await fetch(`${API_URL}/${queueId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataToSave)
      });
    } catch (err) {
      console.error('Error saving queue data:', err);
      setError('Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // Text-to-speech function
  const speak = (text) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const femaleVoice = voices.find(voice => 
        voice.name.toLowerCase().includes('female') || 
        voice.name.toLowerCase().includes('woman') ||
        voice.name.includes('Samantha') ||
        voice.name.includes('Victoria') ||
        voice.name.includes('Karen')
      );
      
      if (femaleVoice) {
        utterance.voice = femaleVoice;
      }
      
      utterance.rate = 0.9;
      utterance.pitch = 1.1;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Print ticket function
  const printTicket = (number, counterName) => {
    const currentDate = new Date().toLocaleString();
    
    // Create a hidden iframe for printing
    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'absolute';
    printFrame.style.top = '-1000px';
    printFrame.style.left = '-1000px';
    document.body.appendChild(printFrame);
    
    const printDocument = printFrame.contentDocument || printFrame.contentWindow.document;
    
    printDocument.open();
    printDocument.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Queue Ticket #${number}</title>
          <style>
            @page {
              size: 80mm 100mm;
              margin: 0;
            }
            body {
              font-family: Arial, sans-serif;
              text-align: center;
              padding: 10mm;
              margin: 0;
              display: flex;
              flex-direction: column;
              justify-content: center;
              min-height: 80mm;
            }
            .ticket {
              border: 2px dashed #333;
              padding: 10mm;
              border-radius: 5px;
            }
            .header {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 5mm;
              color: #333;
              text-transform: uppercase;
              letter-spacing: 1px;
            }
            .counter-name {
              font-size: 14px;
              color: #666;
              margin-bottom: 3mm;
            }
            .number {
              font-size: 48px;
              font-weight: bold;
              color: #2563eb;
              margin: 5mm 0;
              line-height: 1;
            }
            .date {
              font-size: 10px;
              color: #666;
              margin-top: 5mm;
            }
            .message {
              font-size: 12px;
              margin-top: 5mm;
              color: #333;
              font-style: italic;
            }
            .divider {
              border-top: 1px solid #ccc;
              margin: 5mm 0;
            }
            @media print {
              body { 
                margin: 0;
                padding: 5mm;
              }
              .ticket { 
                border: 2px dashed #333;
                page-break-inside: avoid;
              }
            }
            @media screen {
              body {
                background: white;
              }
            }
          </style>
        </head>
        <body>
          <div class="ticket">
            <div class="header">Queue Ticket</div>
            <div class="counter-name">${counterName}</div>
            <div class="divider"></div>
            <div class="number">#${number}</div>
            <div class="message">Please wait for your number to be called</div>
            <div class="divider"></div>
            <div class="date">${currentDate}</div>
          </div>
        </body>
      </html>
    `);
    printDocument.close();
    
    // Wait for content to load then print
    printFrame.contentWindow.focus();
    
    setTimeout(() => {
      try {
        printFrame.contentWindow.print();
        // Remove iframe after printing
        setTimeout(() => {
          document.body.removeChild(printFrame);
        }, 1000);
      } catch (e) {
        console.error('Print failed:', e);
        // Fallback to window.print()
        const printContent = `
          <div style="text-align: center; padding: 40px; font-family: Arial;">
            <h2>QUEUE TICKET</h2>
            <h3 style="color: #666;">${counterName}</h3>
            <h1 style="font-size: 72px; color: #2563eb; margin: 20px 0;">#${number}</h1>
            <p>Please wait for your number to be called</p>
            <p style="color: #666; font-size: 12px;">${currentDate}</p>
          </div>
        `;
        
        const originalContent = document.body.innerHTML;
        document.body.innerHTML = printContent;
        window.print();
        document.body.innerHTML = originalContent;
        window.location.reload(); // Reload to restore React app
      }
    }, 250);
  };

  // Take a number function for a specific counter
  const takeNumber = async (counterId) => {
    const counterIndex = counters.findIndex(c => c.id === counterId);
    if (counterIndex === -1) return;
    
    const counter = counters[counterIndex];
    const newNumber = counter.lastNumber + 1;
    
    const updatedCounters = [...counters];
    updatedCounters[counterIndex] = {
      ...counter,
      queue: [...counter.queue, newNumber],
      lastNumber: newNumber
    };
    
    setCounters(updatedCounters);
    await saveQueueData(updatedCounters);
    printTicket(newNumber, counter.name);
  };

  // Serve next function for a specific counter
  const serveNext = async (counterId) => {
    const counterIndex = counters.findIndex(c => c.id === counterId);
    if (counterIndex === -1) return;
    
    const counter = counters[counterIndex];
    if (counter.queue.length === 0) return;
    
    const nextNumber = counter.queue[0];
    const updatedQueue = counter.queue.slice(1);
    const updatedServedNumbers = [...counter.servedNumbers, nextNumber];
    
    const updatedCounters = [...counters];
    updatedCounters[counterIndex] = {
      ...counter,
      queue: updatedQueue,
      currentServing: nextNumber,
      servedNumbers: updatedServedNumbers
    };
    
    setCounters(updatedCounters);
    await saveQueueData(updatedCounters);
    
    speak(`Now serving number ${nextNumber} at ${counter.name}`);
  };

  // Repeat current number for a counter
  const repeatNumber = (counterId) => {
    const counter = counters.find(c => c.id === counterId);
    if (counter && counter.currentServing) {
      speak(`Now serving number ${counter.currentServing} at ${counter.name}`);
    }
  };

  // Reset a specific counter
  const resetCounter = async (counterId) => {
    if (window.confirm('Are you sure you want to reset this counter\'s queue?')) {
      const counterIndex = counters.findIndex(c => c.id === counterId);
      if (counterIndex === -1) return;
      
      const updatedCounters = [...counters];
      updatedCounters[counterIndex] = {
        ...updatedCounters[counterIndex],
        queue: [],
        lastNumber: 0,
        currentServing: null,
        servedNumbers: []
      };
      
      setCounters(updatedCounters);
      await saveQueueData(updatedCounters);
    }
  };

  // Reset entire system
  const resetSystem = async () => {
    if (window.confirm('Are you sure you want to reset the ENTIRE queue system? This will clear all counters.')) {
      const resetCounters = counters.map(counter => ({
        ...counter,
        queue: [],
        lastNumber: 0,
        currentServing: null,
        servedNumbers: []
      }));
      
      setCounters(resetCounters);
      await saveQueueData(resetCounters);
    }
  };

  // Add new counter
  const addCounter = async () => {
    const name = prompt('Enter counter name:');
    if (name) {
      const newCounter = {
        id: Date.now(),
        name: name.trim(),
        currentServing: null,
        queue: [],
        lastNumber: 0,
        servedNumbers: []
      };
      const newCounters = [...counters, newCounter];
      setCounters(newCounters);
      await saveQueueData(newCounters);
    }
  };

  // Remove counter
  const removeCounter = async (counterId) => {
    if (counters.length > 1 && window.confirm('Are you sure you want to remove this counter?')) {
      const newCounters = counters.filter(c => c.id !== counterId);
      setCounters(newCounters);
      await saveQueueData(newCounters);
    }
  };

  // Refresh data manually
  const refreshData = () => {
    loadQueueData();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading queue system...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* View Toggle */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-800">Queue Management System</h1>
              {saving && (
                <div className="flex items-center gap-2 text-sm text-blue-600">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <button
                onClick={refreshData}
                className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => setView('admin')}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                  view === 'admin' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Monitor className="w-4 h-4" />
                Admin View
              </button>
              <button
                onClick={() => setView('customer')}
                className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                  view === 'customer' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <Users className="w-4 h-4" />
                Customer View
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <p className="text-red-800">{error}</p>
            <button
              onClick={() => setError(null)}
              className="text-red-600 hover:text-red-800"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {view === 'admin' ? (
          <AdminView
            counters={counters}
            takeNumber={takeNumber}
            serveNext={serveNext}
            repeatNumber={repeatNumber}
            resetCounter={resetCounter}
            resetSystem={resetSystem}
            addCounter={addCounter}
            removeCounter={removeCounter}
          />
        ) : (
          <CustomerView counters={counters} />
        )}
      </div>
    </div>
  );
};

// Admin View Component
const AdminView = ({ 
  counters, 
  takeNumber, 
  serveNext, 
  repeatNumber, 
  resetCounter,
  resetSystem,
  addCounter,
  removeCounter 
}) => {
  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">System Controls</h2>
        <div className="flex flex-wrap gap-4">
          <button
            onClick={addCounter}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Monitor className="w-5 h-5" />
            Add Counter
          </button>
          <button
            onClick={resetSystem}
            className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-5 h-5" />
            Reset All Counters
          </button>
        </div>
      </div>

      {/* Counters Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {counters.map(counter => (
          <CounterManagement
            key={counter.id}
            counter={counter}
            onTakeNumber={() => takeNumber(counter.id)}
            onServeNext={() => serveNext(counter.id)}
            onRepeat={() => repeatNumber(counter.id)}
            onReset={() => resetCounter(counter.id)}
            onRemove={() => removeCounter(counter.id)}
            canRemove={counters.length > 1}
          />
        ))}
      </div>
    </div>
  );
};

// Counter Management Component
const CounterManagement = ({ 
  counter, 
  onTakeNumber, 
  onServeNext, 
  onRepeat, 
  onReset,
  onRemove, 
  canRemove 
}) => {
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-6">
        <h3 className="text-xl font-semibold">{counter.name}</h3>
        <div className="flex gap-2">
          <button
            onClick={onReset}
            className="text-orange-600 hover:text-orange-700 text-sm"
          >
            Reset Queue
          </button>
          {canRemove && (
            <button
              onClick={onRemove}
              className="text-red-600 hover:text-red-700 text-sm"
            >
              Remove Counter
            </button>
          )}
        </div>
      </div>

      {/* Status Display */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-1">Now Serving</p>
          <p className="text-3xl font-bold text-blue-600">
            {counter.currentServing || '-'}
          </p>
        </div>
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-1">In Queue</p>
          <p className="text-3xl font-bold text-green-600">
            {counter.queue.length}
          </p>
        </div>
        <div className="text-center">
          <p className="text-sm text-gray-500 mb-1">Next</p>
          <p className="text-3xl font-bold text-purple-600">
            {counter.queue[0] || '-'}
          </p>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <button
          onClick={onTakeNumber}
          className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
        >
          <Printer className="w-4 h-4" />
          Take Number
        </button>
        <button
          onClick={onServeNext}
          disabled={counter.queue.length === 0}
          className={`px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors ${
            counter.queue.length > 0
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          <SkipForward className="w-4 h-4" />
          Serve Next
        </button>
        <button
          onClick={onRepeat}
          disabled={!counter.currentServing}
          className={`px-4 py-2 rounded-lg flex items-center justify-center gap-2 transition-colors col-span-2 ${
            counter.currentServing
              ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
              : 'bg-gray-200 text-gray-400 cursor-not-allowed'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          Repeat Current Number
        </button>
      </div>

      {/* Queue List */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-2">Queue List</h4>
        {counter.queue.length === 0 ? (
          <p className="text-gray-400 text-center py-4 bg-gray-50 rounded-lg">
            No customers in queue
          </p>
        ) : (
          <div className="grid grid-cols-5 gap-2 max-h-32 overflow-y-auto">
            {counter.queue.map((number, index) => (
              <div
                key={number}
                className={`p-2 text-center rounded-lg font-medium text-sm ${
                  index === 0 
                    ? 'bg-blue-100 text-blue-800 border border-blue-300' 
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {number}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Customer View Component
const CustomerView = ({ counters }) => {
  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-800 mb-2">Now Serving</h2>
        <p className="text-gray-600">Please wait for your number to be called</p>
        <p className="text-sm text-gray-500 mt-2">
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="w-3 h-3" />
            Auto-refreshing every 2 seconds
          </span>
        </p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {counters.map(counter => (
          <div key={counter.id} className="bg-white rounded-lg shadow-lg p-8">
            <h3 className="text-xl font-semibold text-gray-700 mb-6 text-center">
              {counter.name}
            </h3>
            
            <div className="bg-blue-50 rounded-lg p-6 mb-4">
              <p className="text-sm text-blue-600 font-medium text-center mb-2">Now Serving</p>
              <p className="text-5xl font-bold text-blue-700 text-center">
                {counter.currentServing || '-'}
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-gray-50 rounded p-3">
                <p className="text-xs text-gray-500">In Queue</p>
                <p className="text-lg font-semibold text-gray-700">{counter.queue.length}</p>
              </div>
              <div className="bg-gray-50 rounded p-3">
                <p className="text-xs text-gray-500">Next Up</p>
                <p className="text-lg font-semibold text-gray-700">{counter.queue[0] || '-'}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {counters.every(c => !c.currentServing) && (
        <div className="text-center text-gray-500 mt-12">
          <Hash className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p className="text-xl">No customers being served at the moment</p>
        </div>
      )}
    </div>
  );
};

export default App;