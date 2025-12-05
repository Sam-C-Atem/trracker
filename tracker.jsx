import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, query, onSnapshot, doc, setDoc, serverTimestamp, setLogLevel, deleteDoc } from 'firebase/firestore';
import { Battery, LocateFixed, Signal, Clock, Droplets, CreditCard, Lock, Unlock, Tag, Phone, Printer, User } from 'lucide-react';

// --- Global Firebase Configuration and Initialization ---
// MANDATORY: Use the global variables provided by the environment
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

// Set up logging for debugging
setLogLevel('debug');

let app;
let db;
let auth;

try {
    app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
} catch (error) {
    console.error("Firebase Initialization Error:", error);
}

// Helper function to format the phone number ID for display
const formatPhoneId = (id) => {
    // Only format if it starts with +211
    if (id.startsWith('+211') && id.length >= 13) {
        // Expected format: +211912345678 -> +211 912 345 678
        const num = id.substring(4);
        if (num.length >= 9) {
            return `+211 ${num.substring(0, 3)} ${num.substring(3, 6)} ${num.substring(6, 9)}`;
        }
    }
    return id; // Return as is if format is unexpected
};

// --- Reusable Cow Horn SVG Logo Component ---
const CowHornLogo = ({ className = "w-12 h-12 text-indigo-700" }) => (
    <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className} 
    >
        <path d="M12 2C7.3 2 3.4 5.3 3.1 9.9c-.1 1.7.5 3.3 1.5 4.6l-2.4 2.8c-.3.4-.2 1.1.2 1.4.2.2.5.3.7.3.3 0 .6-.1.8-.4l2.4-2.8c1.3.9 2.9 1.5 4.6 1.5 4.7 0 8.6-3.3 8.9-7.9.1-1.7-.5-3.3-1.5-4.6l2.4-2.8c.3-.4.2-1.1-.2-1.4-.2-.2-.5-.3-.7-.3-.3 0-.6.1-.8.4l-2.4 2.8c-1.3-.9-2.9-1.5-4.6-1.5zM12 4c3.4 0 6.2 2.4 6.6 5.7.1 1.2-.3 2.4-.9 3.4l-.5.6c-.4-.3-.8-.6-1.3-.8-1.5-.7-3.2-1.1-4.9-1.1-1.7 0-3.4.4-4.9 1.1-.5.2-.9.5-1.3.8l-.5-.6c-.6-1-1-2.2-.9-3.4C5.8 6.4 8.6 4 12 4z"/>
    </svg>
);

// --- Nested Login Screen Component ---
// This component handles the visual layout of the login form
const LoginScreen = ({ username, setUsername, password, setPassword, error, handleLogin, statusMessage }) => (
    <div className="flex items-center justify-center min-h-screen -mt-16">
        <div className="w-full max-w-md">
            {/* REMOVED: border-t-4 border-indigo-600 AND changed shadow-2xl to shadow-lg */}
            <div className="bg-white p-8 rounded-xl shadow-lg">
                <div className="flex flex-col items-center mb-6">
                    {/* Cow Horn Logo Added Here */}
                    <div className="mb-4 bg-indigo-100 p-3 rounded-full shadow-md">
                        <CowHornLogo className="w-10 h-10 text-indigo-700" />
                    </div>
                    {/* Title, now centered and h3 as requested */}
                    <h3 className="text-2xl font-bold text-gray-900 text-center">South Sudan Animal Tracker Admin</h3>
                    <p className="text-sm text-gray-500 mt-1">Enter credentials to monitor the herd.</p>
                </div>
                <form onSubmit={handleLogin} className="space-y-4">
                    <div>
                        {/* User Symbol in Label */}
                        <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                            <User className="w-4 h-4 mr-2 text-indigo-600" />
                            Username
                        </label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            // UPDATED: Placeholder text
                            placeholder="Enter Username" 
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition"
                        />
                    </div>
                    <div>
                        {/* Lock Symbol in Label */}
                        <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center">
                            <Lock className="w-4 h-4 mr-2 text-indigo-600" />
                            Password
                        </label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            // UPDATED: Placeholder text
                            placeholder="Enter Password 🔒" 
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition"
                        />
                    </div>
                    {error && (
                        <div className="text-red-600 text-sm font-medium bg-red-100 p-2 rounded-lg text-center border border-red-300">
                            {error}
                        </div>
                    )}
                    <button
                        type="submit"
                        className="w-full py-3 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition transform active:scale-[0.99]"
                    >
                        Sign In
                    </button>
                </form>
            </div>
            {/* System Status Message */}
            <div className="mt-4 text-center text-sm text-gray-500">
                System Status: <span className="font-mono text-xs">{statusMessage}</span>
            </div>
            
            {/* Login Screen Footer (New) */}
            <footer className="mt-4 pt-4 text-center text-xs text-gray-500 border-t border-gray-300">
                <p>&copy; {new Date().getFullYear()} South Sudan Tracking Initiative.</p>
                <p className="mt-1">Secure Admin Login Portal.</p>
            </footer>
        </div>
    </div>
);


// --- Main Component Definition ---

const App = () => {
    const [cows, setCows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState(null);
    const [isAuthReady, setIsAuthReady] = useState(false);
    const [statusMessage, setStatusMessage] = useState("Initializing system...");
    const [subscriptionStatus, setSubscriptionStatus] = useState('Unknown');
    const [customTrackerId, setCustomTrackerId] = useState(''); 
    
    // States for custom Admin login
    const [isAppAuthenticated, setIsAppAuthenticated] = useState(false);
    const [loginUsername, setLoginUsername] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [loginError, setLoginError] = useState('');
    
    // State for delete confirmation
    const [deletingCowId, setDeletingCowId] = useState(null);

    const COW_COLLECTION_PATH = `artifacts/${appId}/public/data/cows`;
    const getSubscriptionDocRef = (uid) => doc(db, `artifacts/${appId}/users/${uid}/status/subscription`);
    
    // Plain text credentials for comparison
    const ADMIN_USERNAME = "Admin"; // Case sensitive!
    const ADMIN_PASSWORD = "admin123"; // Plain text password
    const COUNTRY_CODE = '+211';


    // Function to handle custom Admin login
    const handleAppLogin = (e) => {
        e.preventDefault();
        setLoginError('');

        // Trim whitespace from input fields before comparison (Fix for mobile input issues)
        const usernameInput = loginUsername.trim();
        const passwordInput = loginPassword.trim();

        console.log("--- Login Attempt (Plain Text Comparison with Trim) ---");
        console.log(`Trimmed Username: '${usernameInput}' (Expected: '${ADMIN_USERNAME}')`);
        console.log(`Trimmed Password: '${passwordInput}' (Expected: 'admin123')`);
        
        // 1. Compare Username (Case-sensitive)
        if (usernameInput !== ADMIN_USERNAME) {
            setLoginError("Invalid username or password. Check case ('Admin') and ensure no extra spaces.");
            setStatusMessage("Admin login failed: Invalid username.");
            return;
        }

        // 2. Compare Password (Plain text)
        if (passwordInput === ADMIN_PASSWORD) {
            setIsAppAuthenticated(true);
            setStatusMessage("Admin login successful. Access granted.");
            console.log("Status: Login successful.");
        } else {
            setLoginError("Invalid password. Please ensure you entered 'admin123' and check for extra spaces.");
            setStatusMessage("Admin login failed: Password mismatch.");
            console.log("Status: Password mismatch.");
        }
    };


    // 1. Firebase Authentication & Setup
    useEffect(() => {
        if (!app || !auth) return;

        const authenticate = async () => {
            try {
                if (initialAuthToken) {
                    await signInWithCustomToken(auth, initialAuthToken);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Authentication failed:", error);
                setStatusMessage(`Authentication failed: ${error.message}`);
            }
        };

        const unsubscribe = onAuthStateChanged(auth, (user) => {
            if (user) {
                setUserId(user.uid);
                setStatusMessage(`Authenticated as user: ${user.uid.substring(0, 8)}...`);
            } else {
                setUserId(null);
                setStatusMessage("Signed out, waiting for sign-in...");
            }
            setIsAuthReady(true);
        });

        authenticate();

        return () => unsubscribe();
    }, []);

    // 2. Real-time Subscription Listener
    useEffect(() => {
        if (!isAuthReady || !db || !userId || !isAppAuthenticated) return;

        const subDocRef = getSubscriptionDocRef(userId);

        const unsubscribe = onSnapshot(subDocRef, (docSnap) => {
            if (docSnap.exists() && docSnap.data().status) {
                const status = docSnap.data().status;
                setSubscriptionStatus(status);
                setStatusMessage(`Subscription status updated to: ${status}`);
            } else {
                setSubscriptionStatus('Inactive');
                setDoc(subDocRef, { status: 'Inactive', initializedAt: serverTimestamp() }, { merge: true });
            }
        }, (error) => {
            console.error("Subscription snapshot error:", error);
            setStatusMessage(`Subscription check failed: ${error.message}`);
        });

        return () => unsubscribe();
    }, [isAuthReady, userId, isAppAuthenticated]);

    // 3. Real-time Cow Data Listener
    useEffect(() => {
        if (!isAuthReady || !db || !userId || !isAppAuthenticated) {
            if (isAuthReady) setLoading(false);
            return;
        }

        setStatusMessage("Fetching real-time herd data...");

        const cowsQuery = query(collection(db, COW_COLLECTION_PATH));

        const unsubscribe = onSnapshot(cowsQuery, (snapshot) => {
            const fetchedCows = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                lastReport: doc.data().lastReport?.toDate().toLocaleString() || 'N/A'
            }));
            setCows(fetchedCows.sort((a, b) => (a.lastReport > b.lastReport) ? -1 : 1));
            setLoading(false);
            setStatusMessage(`Successfully loaded ${fetchedCows.length} trackers.`);
        }, (error) => {
            console.error("Firestore data snapshot error:", error);
            setStatusMessage(`Data fetching failed: ${error.message}`);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [isAuthReady, userId, isAppAuthenticated]);

    // 4. Data Simulation Function
    const simulateDataReport = async () => {
        if (!isAppAuthenticated) {
            setStatusMessage("ERROR: Must be logged in to simulate data.");
            return;
        }
        if (subscriptionStatus !== 'Active') {
            setStatusMessage("ERROR: Tracker reports are blocked because the Subscription is Inactive.");
            return;
        }

        if (!db) {
            setStatusMessage("ERROR: Database not initialized.");
            return;
        }
        
        // Determine the tracker ID to use
        let newCowId = customTrackerId.trim();
        
        if (newCowId) {
            // If the user provided a number (e.g., 912345678) or a full number (+211912345678)
            if (!newCowId.startsWith(COUNTRY_CODE)) {
                // Prepend the country code if it's missing
                newCowId = COUNTRY_CODE + newCowId;
            }
        } else {
            // Default to randomized ID in the correct format
            const randomSuffix = Math.floor(900000000 + Math.random() * 99999999).toString().substring(0, 9);
            newCowId = COUNTRY_CODE + randomSuffix;
        }
        
        // Basic naming for demonstration based on the new ID format
        const uniqueSuffix = newCowId.slice(-3); // Use the last 3 digits
        const cowNameBase = `Bessie-${uniqueSuffix}`;

        const randomLat = 34.00 + Math.random() * 0.1;
        const randomLon = -118.00 - Math.random() * 0.1;
        const randomSignal = Math.floor(Math.random() * 4) + 1;
        const randomBattery = Math.floor(Math.random() * 100);
        const randomActivity = Math.random() < 0.2 ? 'Grazing' : 'Resting';

        const cowData = {
            cowName: cowNameBase,
            latitude: parseFloat(randomLat.toFixed(6)),
            longitude: parseFloat(randomLon.toFixed(6)),
            signalBars: randomSignal,
            batteryPercent: randomBattery,
            activity: randomActivity,
            lastReport: serverTimestamp(),
        };

        try {
            await setDoc(doc(db, COW_COLLECTION_PATH, newCowId), cowData);
            setStatusMessage(`Simulated report from ${formatPhoneId(newCowId)} successfully!`);
            setCustomTrackerId(''); // Clear input after successful simulation
        } catch (e) {
            console.error("Error simulating data: ", e);
            setStatusMessage(`Error simulating data: ${e.message}`);
        }
    };

    // 5. Subscription Toggle Function
    const toggleSubscription = async () => {
        if (!db || !userId || !isAppAuthenticated) return;

        const newStatus = subscriptionStatus === 'Active' ? 'Inactive' : 'Active';
        const subDocRef = getSubscriptionDocRef(userId);

        try {
            await setDoc(subDocRef, { status: newStatus, lastUpdate: serverTimestamp() }, { merge: true });
            setStatusMessage(`Subscription set to ${newStatus} successfully.`);
        } catch (e) {
            console.error("Error toggling subscription:", e);
            setStatusMessage(`Error toggling subscription: ${e.message}`);
        }
    };
    
    // 6. Delete Cow Function with Confirmation
    const handleDeleteCow = async (cowId) => {
        if (!isAppAuthenticated) {
            setStatusMessage("ERROR: Must be logged in to delete data.");
            return;
        }
        if (!db) {
            setStatusMessage("ERROR: Database not initialized.");
            return;
        }

        if (deletingCowId === cowId) {
            // Confirmation step: Proceed with deletion
            try {
                const cowDocRef = doc(db, COW_COLLECTION_PATH, cowId);
                await deleteDoc(cowDocRef);
                setStatusMessage(`Successfully deleted tracker report: ${formatPhoneId(cowId)}.`);
                setDeletingCowId(null); // Reset confirmation state
            } catch (e) {
                console.error("Error deleting document: ", e);
                setStatusMessage(`Error deleting document: ${e.message}`);
            }
        } else {
            // First click: Set the ID to show the confirmation button
            setDeletingCowId(cowId);
            setStatusMessage(`Click CONFIRM DELETE again for ${formatPhoneId(cowId)}.`);
        }
    };

    // 7. Print Function for ALL Cards (still accessible via browser menu/shortcut)
    const handlePrint = () => {
        window.print();
    };

    // 8. Print Function for a SINGLE Card 
    const handleSinglePrint = (cow) => {
        const formattedId = formatPhoneId(cow.id);
        
        // Generate simple, printable HTML content for the cow
        const printContent = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Tracker Report - ${cow.cowName}</title>
                <style>
                    /* Print Setup: Minimal margins, allowing user to choose portrait or landscape */
                    @page {
                        margin: 1cm;
                    }
                    
                    body { font-family: sans-serif; padding: 20px; line-height: 1.6; max-width: 100%; }
                    .logo-container { text-align: center; margin-bottom: 20px; }
                    .horn-svg { width: 48px; height: 48px; color: #4338ca; } /* Match primary indigo color */
                    h1 { color: #4338ca; border-bottom: 2px solid #ccc; padding-bottom: 5px; text-align: center; }
                    p.id { text-align: center; margin-bottom: 20px; font-weight: 500;}
                    .report-section { margin-top: 15px; border: 1px solid #ddd; padding: 15px; border-radius: 8px; }
                    .report-item { display: flex; justify-content: space-between; margin-bottom: 8px; }
                    .label { font-weight: bold; color: #374151; }
                    .value { color: #1f2937; }
                    .location-link { font-style: italic; color: #6b7280; margin-top: 20px; text-align: center; font-size: 0.9em; }

                    .legal-notice {
                        margin-top: 20px;
                        font-size: 0.75em;
                        color: #6b7280;
                        text-align: center;
                        border: 1px dashed #fca5a5; /* Red-300 equivalent */
                        padding: 10px;
                        border-radius: 4px;
                        background: #fee2e2; /* Red-100 equivalent (Light Red) */
                        font-weight: bold;
                    }

                    .contact-section { margin-top: 20px; padding-top: 15px; border-top: 1px dashed #ccc; text-align: center; }
                    .contact-section h4 { margin-bottom: 8px; color: #4338ca; font-size: 1.1em; }
                    .contact-item { margin: 5px 0; font-size: 0.9em; }
                    .contact-label { font-weight: bold; margin-right: 5px; }
                </style>
            </head>
            <body>
                <div class="logo-container">
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        class="horn-svg"
                    >
                        <path d="M12 2C7.3 2 3.4 5.3 3.1 9.9c-.1 1.7.5 3.3 1.5 4.6l-2.4 2.8c-.3.4-.2 1.1.2 1.4.2.2.5.3.7.3.3 0 .6-.1.8-.4l2.4-2.8c1.3.9 2.9 1.5 4.6 1.5 4.7 0 8.6-3.3 8.9-7.9.1-1.7-.5-3.3-1.5-4.6l2.4-2.8c.3-.4.2-1.1-.2-1.4-.2-.2-.5-.3-.7-.3-.3 0-.6.1-.8.4l-2.4 2.8c-1.3-.9-2.9-1.5-4.6-1.5zM12 4c3.4 0 6.2 2.4 6.6 5.7.1 1.2-.3 2.4-.9 3.4l-.5.6c-.4-.3-.8-.6-1.3-.8-1.5-.7-3.2-1.1-4.9-1.1-1.7 0-3.4.4-4.9 1.1-.5.2-.9.5-1.3.8l-.5-.6c-.6-1-1-2.2-.9-3.4C5.8 6.4 8.6 4 12 4z"/>
                    </svg>
                </div>

                <h1>South Sudan Cattle Tracker Report: ${cow.cowName}</h1>
                <p class="id">Owner Phone/ID: ${formattedId}</p>
                <p class="location-link">Report Generated: ${new Date().toLocaleString()}</p>
                
                <div class="report-section">
                    <div class="report-item"><span class="label">Last Report:</span> <span class="value">${cow.lastReport}</span></div>
                    <div class="report-item"><span class="label">Activity:</span> <span class="value">${cow.activity}</span></div>
                    <div class="report-item"><span class="label">Battery:</span> <span class="value">${cow.batteryPercent}%</span></div>
                    <div class="report-item"><span class="label">Signal:</span> <span class="value">${cow.signalBars} Bar(s)</span></div>
                    <div class="report-item"><span class="label">Latitude:</span> <span class="value">${cow.latitude}</span></div>
                    <div class="report-item"><span class="label">Longitude:</span> <span class="value">${cow.longitude}</span></div>
                </div>

                <p class="location-link">View on Map: https://www.google.com/maps/search/?api=1&query=${cow.latitude},${cow.longitude}</p>

                <p class="legal-notice">
                    NB: "This report is a property of South Sudan Cattle Tracker and its details are to be used where South Sudan Laws apply"
                </p>

                <div class="contact-section">
                    <h4>Contact Information</h4>
                    <div class="contact-item">
                        <span class="contact-label">Email:</span> ssdcattletracker.org
                    </div>
                    <div class="contact-item">
                        <span class="contact-label">Phone:</span> +211 985 759 001
                    </div>
                </div>
            </body>
            </html>
        `;

        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(printContent);
            printWindow.document.close();
            printWindow.focus();
            
            setStatusMessage(`Preparing print report for ${cow.cowName}.`);

            // Wait briefly for content to load before printing
            setTimeout(() => {
                try {
                    printWindow.print();
                } catch(e) {
                    console.error("Print failed:", e);
                } finally {
                    // Close the window after a short delay to allow print dialog to open
                    setTimeout(() => printWindow.close(), 100); 
                }
            }, 300);

        } else {
            setStatusMessage("ERROR: Please allow popups in your browser to generate the individual print report.");
            console.error("Popup blocked for print window.");
        }
    };

    // 9. Utility Functions for UI
    const getBatteryColor = (percent) => {
        if (percent > 70) return 'text-green-500';
        if (percent > 30) return 'text-yellow-500';
        return 'text-red-500';
    };

    const getSignalColor = (bars) => {
        if (bars === 4) return 'text-green-500';
        if (bars >= 2) return 'text-yellow-500';
        return 'text-red-500';
    };
    
    const isPaid = subscriptionStatus === 'Active';

    // 10. Main Render Function
    return (
        <div className="min-h-screen bg-gray-100 p-4 sm:p-6 font-sans">
            <style jsx="true">{`
                /* Print styles to hide non-essential elements for a clean report */
                @media print {
                    .no-print {
                        display: none !important;
                    }
                    /* Ensure all text is black for printing */
                    * {
                        color: #000 !important;
                        background: #fff !important;
                        box-shadow: none !important;
                        border-color: #000 !important;
                    }
                    /* Ensure the grid layout is preserved but simplified */
                    .cow-card {
                        border: 1px solid #ccc;
                        padding: 1rem;
                        margin-bottom: 1rem;
                        page-break-inside: avoid;
                    }
                    .grid-cols-2 {
                        grid-template-columns: 1fr 1fr;
                    }
                    .grid-cols-3 {
                        grid-template-columns: 1fr 1fr 1fr;
                    }

                    /* --- START: Footer Print Style Fix --- */
                    .print-footer {
                        /* Force background and text color printing */
                        background-color: #1f2937 !important; /* Tailwind gray-800 */
                        color: #d1d5db !important; /* Tailwind gray-300 for text */
                        -webkit-print-color-adjust: exact;
                        color-adjust: exact;
                        border-top: 1px solid #4b5563 !important; /* Tailwind gray-700 */
                    }
                    /* Ensure links are readable on the dark background */
                    .print-footer a {
                        color: #a5b4fc !important; /* Tailwind indigo-300 */
                    }
                    /* --- END: Footer Print Style Fix --- */
                }
            `}</style>
            <div className="max-w-7xl mx-auto">
                {isAppAuthenticated ? (
                    <>
                        {/* Header: Centered layout with Logo on top */}
                        <header className="mb-8 pb-6 border-b border-gray-300 flex flex-col items-center justify-center text-center">
                            
                            {/* Cow Horn SVG Logo (Centered and Prominent) */}
                            <div className="mb-4 bg-indigo-100 p-4 rounded-full shadow-sm">
                                <CowHornLogo />
                            </div>

                            {/* Title (h2, Centered) */}
                            <h2 className="text-3xl font-extrabold text-indigo-700 tracking-tight mb-2">
                                South Sudan Cattle Tracking Dashboard
                            </h2>

                            <p className="text-sm text-gray-500">
                                Monitoring {cows.length} Cellular Trackers in Real-Time.
                            </p>
                            <p className="text-xs text-indigo-500 mt-2 no-print">
                                App ID: {appId} | User ID: {userId ? userId.substring(0, 12) + '...' : 'Loading'}
                            </p>
                        </header>

                        {/* Subscription and Simulation Controls (no-print class added) */}
                        <div className="flex flex-col lg:flex-row gap-4 mb-6 no-print">
                            
                            {/* Subscription Status Panel */}
                            <div className="lg:w-1/3 bg-white p-4 rounded-xl shadow-lg border-2 border-dashed border-gray-300">
                                <div className="flex items-center mb-3">
                                    <CreditCard className="w-5 h-5 mr-2 text-indigo-600" />
                                    <h3 className="font-bold text-lg text-gray-800">Subscription Status</h3>
                                </div>
                                <div className="flex flex-col gap-3">
                                    <p className="text-sm font-medium">
                                        Status: 
                                        <span className={`ml-2 px-3 py-1 rounded-full text-xs font-semibold ${isPaid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {subscriptionStatus}
                                        </span>
                                    </p>
                                    <button
                                        onClick={toggleSubscription}
                                        className={`flex items-center justify-center font-medium py-2 px-4 rounded-lg text-sm transition duration-300 ${isPaid ? 'bg-red-500 hover:bg-red-600 text-white' : 'bg-green-500 hover:bg-green-600 text-white'}`}
                                    >
                                        {isPaid ? <Lock className="w-4 h-4 mr-2" /> : <Unlock className="w-4 h-4 mr-2" />}
                                        {isPaid ? 'Deactivate Now' : 'Activate Payment'}
                                    </button>
                                </div>
                            </div>

                            {/* Simulation and Status Controls (New Layout) */}
                            <div className="lg:w-2/3 flex flex-col gap-4">
                                {/* Tracker ID Input */}
                                <div className="bg-white p-4 rounded-xl shadow-lg flex items-center gap-3">
                                    <Phone className="w-5 h-5 text-gray-500 flex-shrink-0" />
                                    <span className="text-sm font-semibold text-gray-700 flex-shrink-0">{COUNTRY_CODE}</span>
                                    <input
                                        type="tel"
                                        placeholder="Enter 9-digit Owner Phone (e.g., 912345678)"
                                        value={customTrackerId}
                                        onChange={(e) => setCustomTrackerId(e.target.value.replace(/[^0-9]/g, ''))} // Allow only numbers
                                        className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 transition duration-150"
                                        maxLength={9} // Maximum 9 digits after +211
                                    />
                                </div>
                                
                                {/* Action Button (Now full width) */}
                                <button
                                    onClick={simulateDataReport}
                                    disabled={!isPaid}
                                    className={`w-full font-semibold py-3 px-6 rounded-lg shadow-md transition duration-300 ${isPaid ? 'bg-indigo-600 hover:bg-indigo-700 text-white transform hover:scale-[1.01] active:scale-[0.99]' : 'bg-gray-400 text-gray-700 cursor-not-allowed'}`}
                                >
                                    <Droplets className="inline w-5 h-5 mr-2" />
                                    {/* TEXT UPDATED HERE */}
                                    {isPaid ? 'Show Report' : 'Reports Blocked'}
                                </button>
                                
                                {/* Status Message */}
                                <div className="bg-white p-3 rounded-lg shadow-inner flex items-center">
                                    <p className="text-sm font-medium text-gray-700 truncate">
                                        System Status: <span className="font-mono text-xs ml-2">{statusMessage}</span>
                                    </p>
                                </div>
                            </div>
                        </div>


                        {/* Cow List Rendering - 1 column on mobile, 2 on medium, 3 on large */}
                        {loading ? (
                            <div className="text-center py-10 text-lg text-indigo-500 font-semibold">
                                <div className="animate-spin inline-block w-8 h-8 border-4 border-t-4 border-indigo-500 border-t-transparent rounded-full mb-3"></div>
                                <p>Loading herd data...</p>
                            </div>
                        ) : cows.length === 0 && isPaid ? (
                            <div className="bg-white p-8 rounded-xl shadow-lg text-center">
                                <Droplets className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                <h3 className="xl font-semibold text-gray-800">No Trackers Reporting</h3>
                                <p className="text-gray-600 mt-2">
                                    Enter an Owner Phone and click the "Show Report" button to generate initial data.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {cows.map((cow) => (
                                    <div key={cow.id} className="bg-white p-5 rounded-xl shadow-lg border-t-4 border-indigo-500 hover:shadow-2xl transition duration-300 cow-card">
                                        <h2 className="text-xl font-bold text-gray-900 truncate mb-2">{cow.cowName}</h2>
                                        
                                        {/* Updated ID Display to reflect Owner Phone */}
                                        <div className="flex items-center text-sm font-mono text-gray-600 mb-4">
                                            <Phone className="w-4 h-4 mr-2 text-indigo-500"/>
                                            <span className="font-semibold text-gray-700">Owner Phone/ID:</span> 
                                            <span className="ml-2">{formatPhoneId(cow.id)}</span>
                                        </div>

                                        {/* Status Grid */}
                                        <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-sm">
                                            <div className="flex items-center text-gray-700">
                                                <Clock className="w-4 h-4 mr-2 text-indigo-500" />
                                                <span className="font-semibold">Last Report:</span>
                                            
                                            </div>
                                            <span className="truncate text-right">{cow.lastReport}</span>

                                            <div className="flex items-center text-gray-700">
                                                <Battery className={`w-4 h-4 mr-2 ${getBatteryColor(cow.batteryPercent)}`} />
                                                <span className="font-semibold">Battery:</span>
                                            </div>
                                            <span className={`font-bold text-right ${getBatteryColor(cow.batteryPercent)}`}>{cow.batteryPercent}%</span>

                                            <div className="flex items-center text-gray-700">
                                                <Signal className={`w-4 h-4 mr-2 ${getSignalColor(cow.signalBars)}`} />
                                                <span className="font-semibold">Signal:</span>
                                            </div>
                                            <span className={`font-bold text-right ${getSignalColor(cow.signalBars)}`}>{cow.signalBars} Bar(s)</span>

                                            <div className="flex items-center text-gray-700">
                                                <Droplets className="w-4 h-4 mr-2 text-purple-500" />
                                                <span className="font-semibold">Activity:</span>
                                            </div>
                                            <span className="font-medium text-right text-gray-800">{cow.activity}</span>
                                        </div>

                                        {/* Location & Action Buttons - NOW COMBINED INTO A SINGLE FLEX ROW */}
                                        <div className="mt-4 pt-4 border-t border-gray-200">
                                            <div className="flex items-center text-sm text-gray-700 font-semibold mb-2">
                                                <LocateFixed className="w-4 h-4 mr-2 text-pink-500" />
                                                Current Location
                                            </div>
                                            <p className="text-xs font-mono bg-gray-50 p-2 rounded-md mb-2">
                                                Lat: {cow.latitude}, Lon: {cow.longitude}
                                            </p>

                                            {/* Action Buttons: View, Print, Delete - all inline and flex-1 */}
                                            <div className="flex gap-2 mt-2 no-print">
                                                <a
                                                    href={`https://www.google.com/maps/search/?api=1&query=${cow.latitude},${cow.longitude}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    // Increased padding and added active state for better mobile touch experience
                                                    className="flex-1 block text-center text-xs font-medium py-2 rounded-md bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition active:bg-indigo-200"
                                                >
                                                    View on Map
                                                </a>
                                                <button
                                                    onClick={() => handleSinglePrint(cow)}
                                                    // Increased padding and added active scale for better mobile touch experience
                                                    className="flex-1 flex items-center justify-center text-xs font-medium py-2 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 transition transform active:scale-[0.98]"
                                                >
                                                    <Printer className="w-3 h-3 mr-1" />
                                                    Print Card
                                                </button>
                                                
                                                {/* Delete Button / Confirmation - now inline */}
                                                <button
                                                    onClick={() => handleDeleteCow(cow.id)}
                                                    className={`flex-1 flex items-center justify-center text-xs font-medium py-2 rounded-md transition duration-300 transform active:scale-[0.98] ${
                                                        deletingCowId === cow.id 
                                                            ? 'bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg' 
                                                            : 'bg-red-100 hover:bg-red-200 text-red-600'
                                                    }`}
                                                >
                                                    {deletingCowId === cow.id ? (
                                                        <>
                                                            <Unlock className="w-3 h-3 mr-1" />
                                                            Confirm
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Tag className="w-3 h-3 mr-1" />
                                                            Delete
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        
                        {/* Footer Section (no-print class removed, print-footer added) */}
                        <footer className="mt-12 pt-6 bg-gray-800 border-t border-gray-700 text-center p-4 rounded-t-xl print-footer">
                            <p className="text-sm font-medium text-gray-300 mb-2">
                                Contact:
                            </p>
                            <p className="text-xs text-gray-400">
                                Email: <a href="mailto:ssdcattletracker.org" className="text-indigo-400 hover:text-indigo-300 font-semibold">ssdcattletracker.org</a>
                            </p>
                            <p className="text-xs text-gray-400 mb-4">
                                Phone: <a href="tel:+211985759001" className="text-indigo-400 hover:text-indigo-300 font-semibold">+211 985 759 001</a>
                            </p>
                            <p className="text-xs text-gray-400">
                                &copy; {new Date().getFullYear()} South Sudan Tracking Initiative. All Rights Reserved.
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Powered by Cellular IoT and Real-Time Firestore Data.
                            </p>
                        </footer>
                    </>
                ) : (
                    <LoginScreen
                        username={loginUsername}
                        setUsername={setLoginUsername}
                        password={loginPassword}
                        setPassword={setLoginPassword}
                        error={loginError}
                        handleLogin={handleAppLogin}
                        statusMessage={statusMessage}
                    />
                )}
            </div>
        </div>
    );
};

export default App;