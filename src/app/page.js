"use client";

import { useState, useEffect } from "react";

export default function Home() {
  const [url, setUrl] = useState("");
  const [transcript, setTranscript] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedTranscripts, setSavedTranscripts] = useState([]);
  const [combinedSavedText, setCombinedSavedText] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  // Load saved data from localStorage on mount
  useEffect(() => {
    // Load individual saved items
    const saved = localStorage.getItem("savedTranscripts");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const normalized = parsed.map(item => ({
          ...item,
          fullText: item.fullText || (item.transcript ? item.transcript.map(t => t.text).join("\n") : "")
        }));
        setSavedTranscripts(normalized);
      } catch (e) {
        console.error("Failed to parse saved transcripts", e);
      }
    }

    // Load combined text
    const combined = localStorage.getItem("combinedSavedText");
    if (combined) {
      setCombinedSavedText(combined);
    }
  }, []);

  const getTranscript = async () => {
    if (!url.trim()) {
      setError("Please paste a valid YouTube URL.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/transcript", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (!data.success) {
        setError(data.message || "Failed to fetch transcript.");
        return;
      }

      setTranscript(data.transcript);
    } catch (err) {
      console.error(err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getFullText = () => {
    if (!transcript || transcript.length === 0) return "";
    return transcript.map((item) => item.text).join("\n");
  };

  const copyFullTranscript = () => {
    const text = getFullText();
    if (!text) {
      alert("No transcript to copy.");
      return;
    }
    navigator.clipboard.writeText(text);
    alert("Current transcript copied to clipboard!");
  };

  // 📌 Save current transcript – APPENDS to combined text
  const saveTranscript = () => {
    if (transcript.length === 0) {
      setSaveMessage("⚠️ No transcript to save. Please fetch one first.");
      setTimeout(() => setSaveMessage(""), 3000);
      return;
    }

    const fullText = getFullText();
    const timestamp = new Date().toLocaleString();
    const newSave = {
      id: Date.now(),
      timestamp: timestamp,
      url: url,
      transcript: transcript,
      fullText: fullText,
      segmentCount: transcript.length,
    };

    // Update individual saved items
    const updated = [newSave, ...savedTranscripts];
    setSavedTranscripts(updated);
    localStorage.setItem("savedTranscripts", JSON.stringify(updated));

    // 📝 Append to combined text
    const separator = "\n\n" + "=".repeat(80) + "\n";
    const header = `📌 Transcript from: ${url}\n🕐 Saved: ${timestamp}\n📄 Segments: ${transcript.length}\n\n`;
    const newCombined = combinedSavedText 
      ? combinedSavedText + separator + header + fullText   // ← append
      : header + fullText;                                  // ← first save

    setCombinedSavedText(newCombined);
    localStorage.setItem("combinedSavedText", newCombined);

    setSaveMessage("✅ Transcript saved and appended successfully!");
    setTimeout(() => setSaveMessage(""), 3000);
  };

  const loadSavedTranscript = (saved) => {
    if (saved.transcript && saved.transcript.length > 0) {
      setTranscript(saved.transcript);
      setUrl(saved.url || "");
      setError("");
    } else {
      setError("Saved transcript is empty or corrupted.");
    }
  };

  const deleteSavedTranscript = (id) => {
    const updated = savedTranscripts.filter((item) => item.id !== id);
    setSavedTranscripts(updated);
    localStorage.setItem("savedTranscripts", JSON.stringify(updated));
    rebuildCombinedText(updated);
  };

  const clearAllSaved = () => {
    if (window.confirm("Are you sure you want to clear all saved transcripts?")) {
      setSavedTranscripts([]);
      localStorage.removeItem("savedTranscripts");
      setCombinedSavedText("");
      localStorage.removeItem("combinedSavedText");
      setSaveMessage("🗑️ All saved transcripts cleared.");
      setTimeout(() => setSaveMessage(""), 3000);
    }
  };

  const rebuildCombinedText = (items) => {
    if (items.length === 0) {
      setCombinedSavedText("");
      localStorage.removeItem("combinedSavedText");
      return;
    }
    let combined = "";
    items.forEach((item, index) => {
      const header = `📌 Transcript from: ${item.url}\n🕐 Saved: ${item.timestamp}\n📄 Segments: ${item.segmentCount}\n\n`;
      const text = item.fullText || (item.transcript ? item.transcript.map(t => t.text).join("\n") : "");
      if (index > 0) {
        combined += "\n\n" + "=".repeat(80) + "\n";
      }
      combined += header + text;
    });
    setCombinedSavedText(combined);
    localStorage.setItem("combinedSavedText", combined);
  };

  const copyAllSaved = () => {
    if (!combinedSavedText) {
      alert("No saved transcripts to copy.");
      return;
    }
    navigator.clipboard.writeText(combinedSavedText);
    alert("All saved transcripts copied to clipboard!");
  };

  const getPreviewText = (saved) => {
    if (!saved) return "";
    const text = saved.fullText || (saved.transcript ? saved.transcript.map(t => t.text).join("\n") : "");
    if (text.length > 100) {
      return text.substring(0, 100) + "...";
    }
    return text;
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-6 md:p-10 transition-colors duration-300">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-extrabold text-center mb-6 text-gray-800 dark:text-white tracking-tight">
          🎬 YouTube Transcript Tool
        </h1>
        <p className="text-center text-gray-600 dark:text-gray-300 mb-10 text-lg">
          Paste any YouTube URL and get the full transcript in seconds.
        </p>

        {/* Input and buttons */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              className="flex-1 border-2 border-gray-300 dark:border-gray-600 p-3 rounded-xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
              placeholder="e.g. https://www.youtube.com/watch?v=..."
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setError("");
              }}
            />
            <button
              onClick={getTranscript}
              disabled={loading}
              className={`px-8 py-3 rounded-xl font-semibold text-white transition-all duration-200 shadow-md hover:shadow-lg focus:ring-4 focus:ring-blue-300 ${
                loading
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 active:scale-95"
              }`}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Loading...
                </span>
              ) : (
                "Get Transcript"
              )}
            </button>
          </div>

          {transcript.length > 0 && (
            <div className="flex flex-wrap gap-3 mt-2">
              <button
                onClick={saveTranscript}
                className="px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl font-medium transition-all duration-200 shadow-md hover:shadow-lg focus:ring-4 focus:ring-green-300 flex items-center gap-2"
              >
                💾 Save Transcript (Append)
              </button>
              <button
                onClick={copyFullTranscript}
                className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-medium transition-all duration-200 shadow-md hover:shadow-lg focus:ring-4 focus:ring-purple-300 flex items-center gap-2"
              >
                📋 Copy Current
              </button>
            </div>
          )}
        </div>

        {/* Messages */}
        {saveMessage && (
          <div className={`mt-4 p-3 rounded-lg text-center font-medium ${
            saveMessage.includes("✅") || saveMessage.includes("Saved")
              ? "bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300"
              : saveMessage.includes("🗑️")
              ? "bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300"
              : "bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300"
          }`}>
            {saveMessage}
          </div>
        )}

        {error && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 rounded-lg text-red-700 dark:text-red-300">
            <p className="font-medium">⚠️ {error}</p>
          </div>
        )}

        {/* Current Transcript */}
        {transcript.length > 0 && (
          <div className="mt-10 space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                  📝 Current Transcript
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                    ({transcript.length} segments)
                  </span>
                </h2>
                <button
                  onClick={copyFullTranscript}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors duration-200 flex items-center gap-1"
                >
                  📋 Copy
                </button>
              </div>
              <div className="p-5">
                <textarea
                  readOnly
                  value={getFullText()}
                  className="w-full h-64 p-4 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 font-mono text-sm leading-relaxed resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all duration-200"
                  placeholder="Transcript will appear here..."
                />
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="p-5 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-white">
                  📖 Formatted View
                </h3>
              </div>
              <div className="max-h-[400px] overflow-y-auto p-5 space-y-4">
                {transcript.map((item, i) => (
                  <div
                    key={i}
                    className="group flex gap-4 items-start hover:bg-gray-50 dark:hover:bg-gray-700/50 p-2 -m-2 rounded-lg transition-colors duration-150"
                  >
                    <span className="text-xs font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md min-w-[60px] text-center">
                      {Math.floor(item.offset / 1000)}s
                    </span>
                    <p className="text-gray-800 dark:text-gray-200 leading-relaxed break-words">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Combined Saved Transcripts – All in One Text Field */}
        {combinedSavedText && (
          <div className="mt-10 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                📚 All Saved Transcripts (Combined)
                <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                  ({savedTranscripts.length} items)
                </span>
              </h2>
              <button
                onClick={copyAllSaved}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors duration-200 flex items-center gap-1"
              >
                📋 Copy All
              </button>
            </div>
            <div className="p-5">
              <textarea
                readOnly
                value={combinedSavedText}
                className="w-full min-h-[300px] p-4 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-800 dark:text-gray-200 font-mono text-sm leading-relaxed resize-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all duration-200"
                placeholder="No saved transcripts yet."
              />
            </div>
          </div>
        )}

        {/* Individual Saved Items (for loading) */}
        {savedTranscripts.length > 0 && (
          <div className="mt-10 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                💾 Saved Items (Individual)
              </h2>
              <button
                onClick={clearAllSaved}
                className="px-4 py-2 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-800/40 text-red-700 dark:text-red-300 rounded-lg text-sm font-medium transition-colors duration-200"
              >
                🗑️ Clear All
              </button>
            </div>

            <div className="max-h-[400px] overflow-y-auto p-4 space-y-3">
              {savedTranscripts.map((saved) => (
                <div
                  key={saved.id}
                  className="flex flex-wrap items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/30 rounded-xl border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex-1 min-w-[150px]">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate max-w-[200px] sm:max-w-[300px]">
                      {saved.url || "Unknown URL"}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {saved.segmentCount || 0} segments · Saved: {saved.timestamp || "Unknown time"}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 truncate max-w-[300px]">
                      {getPreviewText(saved)}
                    </p>
                  </div>
                  <div className="flex gap-2 mt-2 sm:mt-0">
                    <button
                      onClick={() => loadSavedTranscript(saved)}
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors duration-200"
                    >
                      Load
                    </button>
                    <button
                      onClick={() => deleteSavedTranscript(saved.id)}
                      className="px-4 py-1.5 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition-colors duration-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty states */}
        {!loading && transcript.length === 0 && !error && savedTranscripts.length === 0 && (
          <div className="mt-16 text-center text-gray-400 dark:text-gray-600">
            <p className="text-xl">🔍 Enter a YouTube URL above to get started.</p>
            <p className="text-sm mt-2">Supports standard watch links and short URLs.</p>
          </div>
        )}

        {!loading && transcript.length === 0 && !error && savedTranscripts.length > 0 && (
          <div className="mt-16 text-center text-gray-400 dark:text-gray-600">
            <p className="text-xl">📄 No transcript loaded. Load a saved one or fetch a new one.</p>
          </div>
        )}

        <footer className="mt-16 text-center text-xs text-gray-400 dark:text-gray-600 border-t border-gray-200 dark:border-gray-700 pt-6">
          Built with Next.js & Tailwind CSS · All rights reserved.
        </footer>
      </div>
    </main>
  );
}
// "use client";

// import { useState } from "react";

// export default function Home() {
//   const [url, setUrl] = useState("");
//   const [transcript, setTranscript] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   const getTranscript = async () => {
//     if (!url.trim()) {
//       setError("Please paste a valid YouTube URL.");
//       return;
//     }
//     setError("");
//     setLoading(true);

//     try {
//       const res = await fetch("/api/transcript", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ url }),
//       });

//       const data = await res.json();

//       if (!data.success) {
//         setError(data.message || "Failed to fetch transcript.");
//         return;
//       }

//       setTranscript(data.transcript);
//     } catch (err) {
//       console.error(err);
//       setError("Something went wrong. Please try again.");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const copyTranscript = () => {
//     const text = transcript.map((item) => item.text).join("\n");
//     navigator.clipboard.writeText(text);
//     alert("Transcript copied to clipboard!");
//   };

//   return (
//     <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 p-6 md:p-10 transition-colors duration-300">
//       <div className="max-w-4xl mx-auto">

//         <h1 className="text-4xl md:text-5xl font-extrabold text-center mb-6 text-gray-800 dark:text-white tracking-tight">
//           🎬 YouTube Transcript Tool
//         </h1>
//         <p className="text-center text-gray-600 dark:text-gray-300 mb-10 text-lg">
//           Paste any YouTube URL and get the full transcript in seconds.
//         </p>

//         {/* Input and button */}
//         <div className="flex flex-col sm:flex-row gap-3">
//           <input
//             className="flex-1 border-2 border-gray-300 dark:border-gray-600 p-3 rounded-xl focus:ring-4 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all duration-200 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 shadow-sm"
//             placeholder="e.g. https://www.youtube.com/watch?v=..."
//             value={url}
//             onChange={(e) => {
//               setUrl(e.target.value);
//               setError("");
//             }}
//           />
//           <button
//             onClick={getTranscript}
//             disabled={loading}
//             className={`px-8 py-3 rounded-xl font-semibold text-white transition-all duration-200 shadow-md hover:shadow-lg focus:ring-4 focus:ring-blue-300 ${
//               loading
//                 ? "bg-gray-400 cursor-not-allowed"
//                 : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 active:scale-95"
//             }`}
//           >
//             {loading ? (
//               <span className="flex items-center gap-2">
//                 <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
//                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
//                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
//                 </svg>
//                 Loading...
//               </span>
//             ) : (
//               "Get Transcript"
//             )}
//           </button>
//         </div>

//         {/* Error message */}
//         {error && (
//           <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/30 border-l-4 border-red-500 rounded-lg text-red-700 dark:text-red-300">
//             <p className="font-medium">⚠️ {error}</p>
//           </div>
//         )}

//         {/* Transcript output */}
//         {transcript.length > 0 && (
//           <div className="mt-10 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
//             <div className="flex flex-wrap items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
//               <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
//                 📝 Transcript
//                 <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
//                   ({transcript.length} segments)
//                 </span>
//               </h2>
//               <button
//                 onClick={copyTranscript}
//                 className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 transition-colors duration-200 flex items-center gap-1"
//               >
//                 📋 Copy
//               </button>
//             </div>

//             <div className="max-h-[500px] overflow-y-auto p-5 space-y-4">
//               {transcript.map((item, i) => (
//                 <div
//                   key={i}
//                   className="group flex gap-4 items-start hover:bg-gray-50 dark:hover:bg-gray-700/50 p-2 -m-2 rounded-lg transition-colors duration-150"
//                 >
//                   <span className="text-xs font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-1 rounded-md min-w-[60px] text-center">
//                     {Math.floor(item.offset / 1000)}s
//                   </span>
//                   <p className="text-gray-800 dark:text-gray-200 leading-relaxed break-words">
//                     {item.text}
//                   </p>
//                 </div>
//               ))}
//             </div>
//           </div>
//         )}

//         {/* Empty state */}
//         {!loading && transcript.length === 0 && !error && (
//           <div className="mt-16 text-center text-gray-400 dark:text-gray-600">
//             <p className="text-xl">🔍 Enter a YouTube URL above to get started.</p>
//             <p className="text-sm mt-2">Supports standard watch links and short URLs.</p>
//           </div>
//         )}

//         <footer className="mt-16 text-center text-xs text-gray-400 dark:text-gray-600 border-t border-gray-200 dark:border-gray-700 pt-6">
//           Built with Next.js & Tailwind CSS · All rights reserved.
//         </footer>
//       </div>
//     </main>
//   );
// }