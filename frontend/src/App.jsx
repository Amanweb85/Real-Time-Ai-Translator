import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { FaMicrophone, FaMicrophoneSlash, FaCopy } from "react-icons/fa";
import { CiSearch } from "react-icons/ci";

// Main App component
const App = () => {
  // State for managing the transcript text
  const [transcript, setTranscript] = useState("");
  // State for managing the search term
  const [searchTerm, setSearchTerm] = useState("");
  // State for managing the translated text
  const [translatedText, setTranslatedText] = useState("");
  // State to check if the browser supports the Web Speech API
  const [isSupported, setIsSupported] = useState(false);
  // State to manage the recording status
  const [isRecording, setIsRecording] = useState(false);
  // State to store the speech recognition object
  const [recognition, setRecognition] = useState(null);
  // State to store any error messages
  const [error, setError] = useState("");
  // State to store the message for the user
  const [message, setMessage] = useState("Click the mic to start");
  // State for managing copied to clipboard status
  const [isCopied, setIsCopied] = useState(false);
  // State for the selected translation language
  const [targetLanguage, setTargetLanguage] = useState("hi");
  // State for translation loading status
  const [isTranslating, setIsTranslating] = useState(false);
  // Check for browser support on component mount
  console.log(targetLanguage);
  useEffect(() => {
    // Check if the Web Speech API is supported
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      const recognitionInstance = new SpeechRecognition();
      recognitionInstance.continuous = true; // Continue listening after a pause
      recognitionInstance.interimResults = true; // Get real-time results
      recognitionInstance.lang = "en-US"; // Set the language
      // Event listener for when speech results are available
      recognitionInstance.onresult = (event) => {
        let interimTranscript = "";
        let finalTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        // Update the state with the new transcript and translate if final
        setTranscript((prev) => prev + finalTranscript);
        setSearchTerm(interimTranscript); // Update search term with interim results
        if (finalTranscript) {
          translateText(finalTranscript);
        }
      };

      // Event listener for when recording ends
      recognitionInstance.onend = () => {
        setIsRecording(false);
        setMessage("Recording ended. Click the mic to restart.");
      };

      // Event listener for errors
      recognitionInstance.onerror = (event) => {
        setError(event.error);
        setIsRecording(false);
        setMessage("Error occurred. Click the mic to restart.");
        console.dir("Speech Recognition Error:", event.error);
      };

      setRecognition(recognitionInstance);
    } else {
      setIsSupported(false);
      setError(
        "Web Speech API is not supported in this browser. Please use Chrome or a compatible browser."
      );
    }
  }, [targetLanguage]);

  // Function to translate the transcribed text
  const translateText = async (text) => {
    if (!text) return;
    setIsTranslating(true);
    setError("");

    try {
      const response = await fetch("http://localhost:3001/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, targetLanguage }),
      });
      if (!response.ok) {
        throw new Error("Translation failed");
      }
      const data = await response.json();
      setTranslatedText(data.translatedText);
    } catch (e) {
      console.error("Translation error:", e);
      setError("Translation failed. Please check the backend server.");
    } finally {
      setIsTranslating(false);
    }
  };

  // Function to start or stop recording
  const toggleRecording = () => {
    if (!isSupported) {
      return;
    }

    if (isRecording) {
      recognition.stop();
      setMessage("Recording stopped. Click the mic to restart.");
    } else {
      try {
        setTranscript(""); // Clear previous transcript
        setTranslatedText(""); // Clear previous translation
        recognition.start();
        setIsRecording(true);
        setError("");
        setMessage("Recording... Speak now.");
      } catch (e) {
        // Catch the error if start() is called while already active
        if (e.message.includes("already started")) {
          console.warn("Recognition already started. Ignored.");
        } else {
          console.error("Error starting recognition:", e);
          setError("Error starting recording. Please try again.");
          setIsRecording(false);
          setMessage("Error starting recording.");
        }
      }
    }
  };

  // Function to handle the copy to clipboard action
  const copyToClipboard = () => {
    if (transcript) {
      navigator.clipboard
        .writeText(transcript)
        .then(() => {
          setIsCopied(true);
          setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
        })
        .catch((err) => {
          console.error("Failed to copy text:", err);
          setError("Failed to copy text. Please try again.");
        });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 text-white p-4 font-inter">
      <div className="w-full max-w-2xl bg-gray-800 p-8 rounded-lg shadow-lg text-center">
        <h1 className="text-3xl sm:text-4xl font-bold mb-6 text-gray-100">
          Voice Translator
        </h1>

        {/* Status and Error Messages */}
        {error && <p className="text-red-500 mb-4">{error}</p>}
        {!isSupported && (
          <p className="text-yellow-400 mb-4">
            Your browser does not support the Web Speech API. Please use Google
            Chrome or a compatible browser.
          </p>
        )}
        <p
          className={`mb-4 text-sm sm:text-base ${
            isRecording ? "text-green-400" : "text-gray-400"
          }`}
        >
          {message}
        </p>

        {/* Microphone Button */}
        <button
          onClick={toggleRecording}
          disabled={!isSupported}
          className={`
            w-20 h-20 rounded-full flex items-center justify-center
            transition-all duration-300 transform
            ${
              isRecording
                ? "bg-red-600 text-white animate-pulse"
                : "bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
            }
            disabled:bg-gray-500 disabled:cursor-not-allowed
          `}
        >
          {isRecording ? (
            <FaMicrophoneSlash className="w-8 h-8" />
          ) : (
            <FaMicrophone className="w-8 h-8" />
          )}
        </button>

        {/* Copy to Clipboard Button */}
        <div className="relative mt-6">
          <button
            onClick={copyToClipboard}
            className={`
              inline-flex items-center space-x-2 px-4 py-2 rounded-full
              text-sm font-semibold transition-all duration-200
              ${
                transcript
                  ? "bg-purple-600 hover:bg-purple-700 text-white"
                  : "bg-gray-600 text-gray-400 cursor-not-allowed"
              }
              disabled:opacity-50 disabled:cursor-not-allowed
            `}
            disabled={!transcript}
          >
            <FaCopy className="h-4 w-4" />
            <span>{isCopied ? "Copied!" : "Copy Text"}</span>
          </button>
        </div>

        {/* Language Selector */}
        <div className="mt-8">
          <label
            htmlFor="language-select"
            className="block text-sm font-medium text-gray-400 mb-2"
          >
            Translate to:
          </label>
          <select
            id="language-select"
            value={targetLanguage}
            onChange={(e) => {
              console.log(e.target.value);
              setTargetLanguage(e.target.value);
            }}
            className="w-full px-4 py-2 bg-gray-700 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="es">Spanish</option>
            <option value="fr">French</option>
            <option value="de">German</option>
            <option value="ja">Japanese</option>
            <option value="ko">Korean</option>
            <option value="hi">Hindi</option>
          </select>
        </div>

        {/* Display the Transcript and Translation */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Original Text
            </label>
            <textarea
              className="w-full h-48 p-4 bg-gray-700 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 resize-none"
              placeholder="Your transcribed text will appear here..."
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}

              // readOnly
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Translated Text
            </label>
            <textarea
              className="w-full h-48 p-4 bg-gray-700 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-200 resize-none"
              placeholder={
                isTranslating
                  ? "Translating..."
                  : "Translation will appear here..."
              }
              value={translatedText}
              readOnly
            />
          </div>
        </div>

        {/* Live Search Input (optional, based on interim results) */}
        <div className="relative mt-6">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <CiSearch className="w-5 h-5 text-gray-400" />
          </div>
          <input
            type="text"
            className="w-full pl-10 pr-4 py-2 bg-gray-700 text-gray-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Live transcription search..."
            value={searchTerm}
            readOnly
          />
        </div>
      </div>
    </div>
  );
};

export default App;
