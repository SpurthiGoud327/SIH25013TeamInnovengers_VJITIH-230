// LokSafar Punjab - Enhanced Rural Transit Platform JavaScript

// Application data
const appData = {
    routes: [
        {
            id: "PB001",
            name: "Amritsar to Kapurthala",
            number: "PB001",
            isHeritage: true,
            fare: 45,
            duration: 90,
            frequency: 30,
            stops: [
                {"id": "AMR001", "name": "Golden Temple", "lat": 31.6200, "lng": 74.8765, "isHeritage": true, "time": 0},
                {"id": "AMR002", "name": "Amritsar Bus Stand", "lat": 31.6340, "lng": 74.8723, "time": 15},
                {"id": "KPT001", "name": "Kapurthala Palace", "lat": 31.3800, "lng": 75.3800, "isHeritage": true, "time": 90}
            ]
        },
        {
            id: "PB002", 
            name: "Ludhiana to Bathinda",
            number: "PB002",
            isHeritage: false,
            fare: 65,
            duration: 120,
            frequency: 45,
            stops: [
                {"id": "LDH001", "name": "Ludhiana Central", "lat": 30.9010, "lng": 75.8573, "time": 0},
                {"id": "BTI001", "name": "Bathinda Junction", "lat": 30.2110, "lng": 74.9455, "time": 120}
            ]
        },
        {
            id: "PB003",
            name: "Chandigarh to Patiala", 
            number: "PB003",
            isHeritage: true,
            fare: 55,
            duration: 75,
            frequency: 25,
            stops: [
                {"id": "CHD001", "name": "Chandigarh ISBT", "lat": 30.7333, "lng": 76.7794, "time": 0},
                {"id": "PTL001", "name": "Patiala Fort", "lat": 30.3398, "lng": 76.3869, "isHeritage": true, "time": 75}
            ]
        },
        {
            id: "PB004",
            name: "Jalandhar to Hoshiarpur",
            number: "PB004", 
            isHeritage: false,
            fare: 35,
            duration: 60,
            frequency: 20,
            stops: [
                {"id": "JLD001", "name": "Jalandhar City", "lat": 31.3260, "lng": 75.5762, "time": 0},
                {"id": "HSP001", "name": "Hoshiarpur", "lat": 31.5300, "lng": 75.9119, "time": 60}
            ]
        }
    ],
    buses: [
        {
            id: "BUS001",
            number: "PB01A1234",
            routeId: "PB001",
            lat: 31.6200,
            lng: 74.8765,
            passengers: 18,
            capacity: 40,
            status: "active",
            nextStop: "Amritsar Bus Stand",
            eta: 12
        },
        {
            id: "BUS002", 
            number: "PB02B5678",
            routeId: "PB002",
            lat: 30.9010,
            lng: 75.8573,
            passengers: 28,
            capacity: 35,
            status: "active",
            nextStop: "Bathinda Junction",
            eta: 95
        },
        {
            id: "BUS003",
            number: "PB03C9012",
            routeId: "PB003", 
            lat: 30.7333,
            lng: 76.7794,
            passengers: 22,
            capacity: 45,
            status: "active",
            nextStop: "Patiala Fort",
            eta: 45
        },
        {
            id: "BUS004",
            number: "PB04D3456",
            routeId: "PB004",
            lat: 31.3260,
            lng: 75.5762,
            passengers: 15,
            capacity: 30,
            status: "active", 
            nextStop: "Hoshiarpur",
            eta: 35
        }
    ],
    systemStats: {
        activeRoutes: 4,
        livePassengers: 83,
        heritageRoutes: 2,
        systemHealth: "99.8%"
    },
    chatbotQueries: {
        english: [
            "What are the bus timings?",
            "How can I book a ticket?", 
            "Where is my bus right now?",
            "Tell me about heritage routes",
            "How to use SOS feature?"
        ],
        hindi: [
            "बस का समय क्या है?",
            "टिकट कैसे बुक करें?",
            "मेरी बस अभी कहाँ है?",
            "विरासत मार्गों के बारे में बताएं",
            "SOS फीचर का उपयोग कैसे करें?"
        ],
        punjabi: [
            "ਬੱਸ ਦਾ ਸਮਾਂ ਕੀ ਹੈ?",
            "ਟਿਕਟ ਕਿਵੇਂ ਬੁੱਕ ਕਰਨਾ ਹੈ?",
            "ਮੇਰੀ ਬੱਸ ਹੁਣ ਕਿੱਥੇ ਹੈ?",
            "ਵਿਰਾਸਤੀ ਰੂਟਾਂ ਬਾਰੇ ਦੱਸੋ",
            "SOS ਫੀਚਰ ਦਾ ਵਰਤੋਂ ਕਿਵੇਂ ਕਰਨਾ ਹੈ?"
        ]
    }
};

// Global variables
let map;
let busMarkers = [];
let currentLanguage = 'en';
let isDriverLoggedIn = false;
let feedbackRatings = {};

// Language translations
const translations = {
    en: {
        welcome: "Welcome to LokSafar Punjab!",
        busArriving: "Bus arriving in",
        minutes: "minutes",
        bookingConfirmed: "Booking confirmed!",
        emergencyAlert: "Emergency alert sent!"
    },
    hi: {
        welcome: "लोकसफर पंजाब में आपका स्वागत है!",
        busArriving: "बस आ रही है",
        minutes: "मिनट में",
        bookingConfirmed: "बुकिंग की पुष्टि हो गई!",
        emergencyAlert: "आपातकालीन अलर्ट भेजा गया!"
    },
    pa: {
        welcome: "ਲੋਕਸਫ਼ਰ ਪੰਜਾਬ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ!",
        busArriving: "ਬੱਸ ਆ ਰਹੀ ਹੈ",
        minutes: "ਮਿੰਟ ਵਿੱਚ",
        bookingConfirmed: "ਬੁਕਿੰਗ ਦੀ ਪੁਸ਼ਟੀ ਹੋ ਗਈ!",
        emergencyAlert: "ਐਮਰਜੈਂਸੀ ਅਲਰਟ ਭੇਜਿਆ ਗਿਆ!"
    }
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    initializeNavigation();
    initializeMap();
    initializeRoutes();
    initializeBooking();
    initializeChatbot();
    initializeSMSService();
    initializeJourneyPlanner();
    initializeFeedback();
    initializeDriverDashboard();
    initializeSOS();
    initializeAccessibility();
    startRealTimeUpdates();
    updateStats();
});

// Scroll to section function - making it global for button clicks
window.scrollToSection = function(sectionId) {
    const element = document.getElementById(sectionId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

// Navigation functionality
function initializeNavigation() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');
    const languageSelector = document.getElementById('languageSelector');
    
    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            navMenu.classList.toggle('hidden');
        });
    }
    
    if (languageSelector) {
        languageSelector.addEventListener('change', (e) => {
            currentLanguage = e.target.value;
            updateLanguage();
        });
    }
    
    // Smooth scrolling for navigation links - fix the navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href').substring(1);
            scrollToSection(targetId);
            
            // Close mobile menu if open
            if (navMenu) {
                navMenu.classList.add('hidden');
            }
        });
    });

    // Fix quick action buttons
    document.querySelectorAll('.quick-actions .btn').forEach(btn => {
        const text = btn.textContent.trim();
        if (text.includes('Track Live Buses')) {
            btn.onclick = () => scrollToSection('tracking');
        } else if (text.includes('Book QR Ticket')) {
            btn.onclick = () => scrollToSection('booking');
        } else if (text.includes('Plan Journey')) {
            btn.onclick = () => scrollToSection('journey-planner');
        } else if (text.includes('Emergency SOS')) {
            btn.onclick = () => showSOS();
        }
    });
}

// Map initialization and real-time tracking
function initializeMap() {
    const mapElement = document.getElementById('trackingMap');
    if (!mapElement) return;
    
    try {
        // Initialize Leaflet map
        map = L.map('trackingMap').setView([31.1471, 75.3412], 8);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(map);
        
        // Add route lines
        appData.routes.forEach(route => {
            if (route.stops.length > 1) {
                const coordinates = route.stops.map(stop => [stop.lat, stop.lng]);
                L.polyline(coordinates, {
                    color: route.isHeritage ? '#DAA520' : '#FF9933',
                    weight: 4,
                    opacity: 0.7
                }).addTo(map);
            }
        });
        
        // Add bus markers
        updateBusMarkers();
        
        // Update bus list
        updateBusList();
    } catch (error) {
        console.error('Map initialization failed:', error);
        // Fallback for map
        mapElement.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; background: var(--color-bg-1); color: var(--color-text);">🗺️ Interactive Bus Tracking Map<br>Live bus locations and routes</div>';
    }
}

function updateBusMarkers() {
    if (!map) return;
    
    // Clear existing markers
    busMarkers.forEach(marker => map.removeLayer(marker));
    busMarkers = [];
    
    appData.buses.forEach(bus => {
        const route = appData.routes.find(r => r.id === bus.routeId);
        const occupancyPercent = (bus.passengers / bus.capacity) * 100;
        
        let markerColor = '#22C55E'; // Green for low occupancy
        if (occupancyPercent > 70) markerColor = '#EF4444'; // Red for high
        else if (occupancyPercent > 40) markerColor = '#F59E0B'; // Yellow for medium
        
        const marker = L.marker([bus.lat, bus.lng], {
            icon: L.divIcon({
                html: `<div style="background: ${markerColor}; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-weight: bold; border: 2px solid white;">🚍</div>`,
                className: 'bus-marker',
                iconSize: [30, 30]
            })
        }).addTo(map);
        
        marker.bindPopup(`
            <div style="text-align: center;">
                <strong>${bus.number}</strong><br>
                Route: ${route ? route.name : 'Unknown'}<br>
                Passengers: ${bus.passengers}/${bus.capacity}<br>
                Next Stop: ${bus.nextStop}<br>
                ETA: ${bus.eta} min
            </div>
        `);
        
        busMarkers.push(marker);
    });
}

function updateBusList() {
    const busList = document.getElementById('activeBusList');
    if (!busList) return;
    
    busList.innerHTML = '';
    
    appData.buses.forEach(bus => {
        const route = appData.routes.find(r => r.id === bus.routeId);
        const occupancyPercent = (bus.passengers / bus.capacity) * 100;
        
        let occupancyClass = 'occupancy-low';
        if (occupancyPercent > 70) occupancyClass = 'occupancy-high';
        else if (occupancyPercent > 40) occupancyClass = 'occupancy-medium';
        
        const busItem = document.createElement('div');
        busItem.className = 'bus-item';
        busItem.innerHTML = `
            <div class="bus-info">
                <h4>${bus.number}</h4>
                <p>${route ? route.name : 'Unknown Route'}</p>
                <p>Next: ${bus.nextStop} (${bus.eta} min)</p>
            </div>
            <div class="occupancy-indicator ${occupancyClass}">
                ${bus.passengers}/${bus.capacity}
            </div>
        `;
        busList.appendChild(busItem);
    });
}

// Route information display
function initializeRoutes() {
    const routeCards = document.getElementById('routeCards');
    if (!routeCards) return;
    
    appData.routes.forEach(route => {
        const card = document.createElement('div');
        card.className = 'route-card';
        card.innerHTML = `
            <div class="route-header">
                <h3>${route.name}</h3>
                ${route.isHeritage ? '<span class="heritage-badge">Heritage</span>' : ''}
            </div>
            <p>Experience the journey through ${route.isHeritage ? 'historic Punjab' : 'beautiful countryside'}</p>
            <div class="route-details">
                <div class="route-detail">
                    <div class="label">Fare</div>
                    <div class="value">₹${route.fare}</div>
                </div>
                <div class="route-detail">
                    <div class="label">Duration</div>
                    <div class="value">${route.duration} min</div>
                </div>
                <div class="route-detail">
                    <div class="label">Frequency</div>
                    <div class="value">${route.frequency} min</div>
                </div>
                <div class="route-detail">
                    <div class="label">Stops</div>
                    <div class="value">${route.stops.length}</div>
                </div>
            </div>
        `;
        routeCards.appendChild(card);
    });
}

// QR Ticket booking system - Fixed
function initializeBooking() {
    const routeSelect = document.getElementById('routeSelect');
    const fromStop = document.getElementById('fromStop');
    const toStop = document.getElementById('toStop');
    const bookTicket = document.getElementById('bookTicket');
    
    if (!routeSelect || !fromStop || !toStop || !bookTicket) return;
    
    // Populate route selector
    appData.routes.forEach(route => {
        const option = document.createElement('option');
        option.value = route.id;
        option.textContent = route.name;
        routeSelect.appendChild(option);
    });
    
    routeSelect.addEventListener('change', (e) => {
        const selectedRoute = appData.routes.find(r => r.id === e.target.value);
        fromStop.innerHTML = '<option value="">Select starting point...</option>';
        toStop.innerHTML = '<option value="">Select destination...</option>';
        
        if (selectedRoute) {
            selectedRoute.stops.forEach(stop => {
                const fromOption = document.createElement('option');
                fromOption.value = stop.id;
                fromOption.textContent = stop.name;
                fromStop.appendChild(fromOption);
                
                const toOption = document.createElement('option');
                toOption.value = stop.id;
                toOption.textContent = stop.name;
                toStop.appendChild(toOption);
            });
        }
    });
    
    bookTicket.addEventListener('click', () => {
        const routeId = routeSelect.value;
        const fromStopId = fromStop.value;
        const toStopId = toStop.value;
        const passengerName = document.getElementById('passengerName').value;
        const passengerPhone = document.getElementById('passengerPhone').value;
        
        if (!routeId || !fromStopId || !toStopId || !passengerName || !passengerPhone) {
            alert('Please fill all fields');
            return;
        }
        
        if (fromStopId === toStopId) {
            alert('Please select different stops');
            return;
        }
        
        // Process booking
        const route = appData.routes.find(r => r.id === routeId);
        const fromStopData = route.stops.find(s => s.id === fromStopId);
        const toStopData = route.stops.find(s => s.id === toStopId);
        
        // Generate QR code (simulated)
        const qrCode = document.getElementById('qrCode');
        const ticketNumber = `QR${Date.now().toString().slice(-6)}`;
        qrCode.innerHTML = `
            <div style="font-family: monospace; font-size: 14px; line-height: 1.4;">
                ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄<br>
                █ ▄▄▄▄▄ █▀█ █▄█<br>
                █ █   █ █▀▀ █▀█<br>
                █ █▄▄▄█ █▀█ █▄█<br>
                █▄▄▄▄▄▄▄▄▄▄▄▄▄▄█<br>
                <strong>${ticketNumber}</strong>
            </div>
        `;
        
        // Fill ticket details
        document.getElementById('ticketRoute').textContent = route.name;
        document.getElementById('ticketFrom').textContent = fromStopData.name;
        document.getElementById('ticketTo').textContent = toStopData.name;
        document.getElementById('ticketFare').textContent = route.fare;
        
        const validity = new Date();
        validity.setHours(validity.getHours() + 24);
        document.getElementById('ticketValidity').textContent = validity.toLocaleString();
        
        // Show ticket result
        document.getElementById('ticketResult').classList.remove('hidden');
        
        // Show confirmation message
        showNotification(translations[currentLanguage].bookingConfirmed);
    });
}

// AI Multilingual Chatbot - Fixed
function initializeChatbot() {
    const chatToggle = document.getElementById('chatToggle');
    const chatWindow = document.getElementById('chatWindow');
    const chatInput = document.getElementById('chatInput');
    const sendMessage = document.getElementById('sendMessage');
    const voiceInput = document.getElementById('voiceInput');
    
    if (!chatToggle || !chatWindow) return;
    
    chatToggle.addEventListener('click', () => {
        chatWindow.classList.toggle('hidden');
        if (!chatWindow.classList.contains('hidden')) {
            updateQuickQuestions();
        }
    });
    
    if (sendMessage) {
        sendMessage.addEventListener('click', () => {
            sendChatMessage();
        });
    }
    
    if (chatInput) {
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendChatMessage();
            }
        });
    }
    
    if (voiceInput) {
        voiceInput.addEventListener('click', () => {
            // Simulate voice input
            chatInput.value = "Where is bus PB01A1234?";
            showNotification("Voice input simulated");
        });
    }
    
    updateQuickQuestions();
}

function updateQuickQuestions() {
    const quickQuestions = document.getElementById('quickQuestions');
    if (!quickQuestions) return;
    
    quickQuestions.innerHTML = '';
    
    const questions = appData.chatbotQueries[currentLanguage] || appData.chatbotQueries.english;
    questions.forEach(question => {
        const btn = document.createElement('button');
        btn.className = 'quick-question';
        btn.textContent = question;
        btn.addEventListener('click', () => {
            const chatInput = document.getElementById('chatInput');
            if (chatInput) {
                chatInput.value = question;
                sendChatMessage();
            }
        });
        quickQuestions.appendChild(btn);
    });
}

function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const messages = document.getElementById('chatMessages');
    
    if (!input || !messages) return;
    
    const message = input.value.trim();
    if (!message) return;
    
    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'message user-message';
    userMsg.innerHTML = `<p>${message}</p>`;
    messages.appendChild(userMsg);
    
    // Generate bot response
    setTimeout(() => {
        const botMsg = document.createElement('div');
        botMsg.className = 'message bot-message';
        botMsg.innerHTML = `<p>${generateChatbotResponse(message)}</p>`;
        messages.appendChild(botMsg);
        messages.scrollTop = messages.scrollHeight;
    }, 1000);
    
    input.value = '';
    messages.scrollTop = messages.scrollHeight;
}

function generateChatbotResponse(message) {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('timing') || lowerMessage.includes('समय') || lowerMessage.includes('ਸਮਾਂ')) {
        return currentLanguage === 'hi' ? 
            'बसें हर 20-45 मिनट में चलती हैं। रूट की जानकारी के लिए रूट सेक्शन देखें।' :
            currentLanguage === 'pa' ?
            'ਬੱਸਾਂ ਹਰ 20-45 ਮਿੰਟ ਵਿੱਚ ਚੱਲਦੀਆਂ ਹਨ। ਰੂਟ ਦੀ ਜਾਣਕਾਰੀ ਲਈ ਰੂਟ ਸੈਕਸ਼ਨ ਵੇਖੋ।' :
            'Buses run every 20-45 minutes. Check the routes section for detailed timings.';
    }
    
    if (lowerMessage.includes('book') || lowerMessage.includes('बुक') || lowerMessage.includes('ਬੁੱਕ')) {
        return currentLanguage === 'hi' ?
            'टिकट बुक करने के लिए "Book QR Ticket" सेक्शन पर जाएं और अपनी जानकारी भरें।' :
            currentLanguage === 'pa' ?
            'ਟਿਕਟ ਬੁੱਕ ਕਰਨ ਲਈ "Book QR Ticket" ਸੈਕਸ਼ਨ ਤੇ ਜਾਓ ਅਤੇ ਆਪਣੀ ਜਾਣਕਾਰੀ ਭਰੋ।' :
            'Go to the "Book QR Ticket" section and fill in your details to book a ticket.';
    }
    
    if (lowerMessage.includes('where') || lowerMessage.includes('कहाँ') || lowerMessage.includes('ਕਿੱਥੇ')) {
        const bus = appData.buses[0];
        return currentLanguage === 'hi' ?
            `बस ${bus.number} अभी ${bus.nextStop} के पास है और ${bus.eta} मिनट में पहुंचेगी।` :
            currentLanguage === 'pa' ?
            `ਬੱਸ ${bus.number} ਹੁਣ ${bus.nextStop} ਦੇ ਨੇੜੇ ਹੈ ਅਤੇ ${bus.eta} ਮਿੰਟ ਵਿੱਚ ਪਹੁੰਚੇਗੀ।` :
            `Bus ${bus.number} is currently near ${bus.nextStop} and will arrive in ${bus.eta} minutes.`;
    }
    
    return currentLanguage === 'hi' ?
        'मैं आपकी मदद के लिए यहाँ हूँ! कृपया अपना प्रश्न पूछें।' :
        currentLanguage === 'pa' ?
        'ਮੈਂ ਤੁਹਾਡੀ ਮਦਦ ਲਈ ਇੱਥੇ ਹਾਂ! ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ ਸਵਾਲ ਪੁੱਛੋ।' :
        'I\'m here to help! Please ask your question about routes, booking, or bus tracking.';
}

// SMS ETA Service
function initializeSMSService() {
    const smsRoute = document.getElementById('smsRoute');
    const smsStop = document.getElementById('smsStop');
    const subscribeSMS = document.getElementById('subscribeSMS');
    const smsLanguage = document.getElementById('smsLanguage');
    
    if (!smsRoute || !smsStop || !subscribeSMS) return;
    
    // Populate SMS route selector
    appData.routes.forEach(route => {
        const option = document.createElement('option');
        option.value = route.id;
        option.textContent = route.name;
        smsRoute.appendChild(option);
    });
    
    smsRoute.addEventListener('change', (e) => {
        const selectedRoute = appData.routes.find(r => r.id === e.target.value);
        smsStop.innerHTML = '<option value="">Select your stop...</option>';
        
        if (selectedRoute) {
            selectedRoute.stops.forEach(stop => {
                const option = document.createElement('option');
                option.value = stop.id;
                option.textContent = stop.name;
                smsStop.appendChild(option);
            });
        }
    });
    
    if (smsLanguage) {
        smsLanguage.addEventListener('change', updateSMSPreview);
    }
    smsRoute.addEventListener('change', updateSMSPreview);
    smsStop.addEventListener('change', updateSMSPreview);
    
    subscribeSMS.addEventListener('click', () => {
        const phone = document.getElementById('smsPhone').value;
        const routeId = smsRoute.value;
        const stopId = smsStop.value;
        const language = smsLanguage ? smsLanguage.value : 'en';
        
        if (!phone || !routeId || !stopId) {
            alert('Please fill all fields');
            return;
        }
        
        showNotification('SMS alerts subscribed successfully!');
    });
    
    // Initial SMS preview update
    updateSMSPreview();
}

function updateSMSPreview() {
    const smsPreview = document.getElementById('smsPreview');
    const smsLanguage = document.getElementById('smsLanguage');
    
    if (!smsPreview) return;
    
    const language = smsLanguage ? smsLanguage.value : 'en';
    const bus = appData.buses[0];
    
    let previewText = '';
    switch(language) {
        case 'hi':
            previewText = `📱 लोकसफर: बस ${bus.number} ${bus.nextStop} पर ${bus.eta} मिनट में पहुंच रही है। यात्री: ${bus.passengers}/${bus.capacity}`;
            break;
        case 'pa':
            previewText = `📱 ਲੋਕਸਫ਼ਰ: ਬੱਸ ${bus.number} ${bus.nextStop} ਤੇ ${bus.eta} ਮਿੰਟ ਵਿੱਚ ਪਹੁੰਚ ਰਹੀ ਹੈ। ਯਾਤਰੀ: ${bus.passengers}/${bus.capacity}`;
            break;
        default:
            previewText = `📱 LokSafar: Bus ${bus.number} arriving at ${bus.nextStop} in ${bus.eta} minutes. Passengers: ${bus.passengers}/${bus.capacity}`;
    }
    
    smsPreview.innerHTML = `<p>${previewText}</p>`;
}

// Multi-Modal Journey Planner
function initializeJourneyPlanner() {
    const planJourney = document.getElementById('planJourney');
    
    if (!planJourney) return;
    
    planJourney.addEventListener('click', () => {
        const from = document.getElementById('journeyFrom').value;
        const to = document.getElementById('journeyTo').value;
        
        if (!from || !to) {
            alert('Please enter both locations');
            return;
        }
        
        const results = document.getElementById('journeyResults');
        if (!results) return;
        
        results.innerHTML = `
            <h3>Journey Options</h3>
            <div class="journey-option" style="background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-base); padding: var(--space-16); margin-bottom: var(--space-12);">
                <h4>🚍 Bus Route</h4>
                <p>From: ${from} → To: ${to}</p>
                <p>Duration: 45-60 minutes | Cost: ₹35-65</p>
                <p>Transfers: Direct route available</p>
            </div>
            <div class="journey-option" style="background: var(--color-surface); border: 1px solid var(--color-border); border-radius: var(--radius-base); padding: var(--space-16); margin-bottom: var(--space-12);">
                <h4>🚂 Train + Bus</h4>
                <p>From: ${from} → Railway Station → ${to}</p>
                <p>Duration: 35-45 minutes | Cost: ₹25-45</p>
                <p>Transfers: 1 at Railway Station</p>
            </div>
        `;
        results.classList.remove('hidden');
    });
}

// Crowd Feedback System
function initializeFeedback() {
    const feedbackBus = document.getElementById('feedbackBus');
    const submitFeedback = document.getElementById('submitFeedback');
    
    if (!feedbackBus || !submitFeedback) return;
    
    // Populate bus selector
    appData.buses.forEach(bus => {
        const option = document.createElement('option');
        option.value = bus.id;
        option.textContent = `${bus.number} - ${appData.routes.find(r => r.id === bus.routeId)?.name || 'Unknown Route'}`;
        feedbackBus.appendChild(option);
    });
    
    // Handle star ratings
    document.querySelectorAll('.star-rating').forEach(rating => {
        const stars = rating.querySelectorAll('span');
        stars.forEach((star, index) => {
            star.addEventListener('click', () => {
                const category = rating.dataset.category;
                const ratingValue = index + 1;
                feedbackRatings[category] = ratingValue;
                
                // Update visual feedback
                stars.forEach((s, i) => {
                    s.classList.toggle('active', i < ratingValue);
                });
            });
        });
    });
    
    submitFeedback.addEventListener('click', () => {
        const busId = feedbackBus.value;
        if (!busId || Object.keys(feedbackRatings).length === 0) {
            alert('Please select a bus and provide ratings');
            return;
        }
        
        // Add feedback to display
        const display = document.getElementById('feedbackDisplay');
        if (display) {
            const feedbackItem = document.createElement('div');
            feedbackItem.className = 'feedback-item';
            feedbackItem.innerHTML = `
                <h4>Bus: ${feedbackBus.options[feedbackBus.selectedIndex].text}</h4>
                <p>Ratings: ${Object.entries(feedbackRatings).map(([cat, rating]) => `${cat}: ${rating}⭐`).join(', ')}</p>
                <p>Submitted: ${new Date().toLocaleString()}</p>
            `;
            display.insertBefore(feedbackItem, display.firstChild);
        }
        
        // Reset form
        feedbackRatings = {};
        document.querySelectorAll('.star-rating span').forEach(star => {
            star.classList.remove('active');
        });
        
        showNotification('Feedback submitted successfully!');
    });
}

// Driver Dashboard
function initializeDriverDashboard() {
    const loginDriver = document.getElementById('loginDriver');
    const driverLogin = document.getElementById('driverLogin');
    const driverControls = document.getElementById('driverControls');
    
    if (!loginDriver) return;
    
    loginDriver.addEventListener('click', () => {
        const driverId = document.getElementById('driverId').value;
        if (!driverId) {
            alert('Please enter driver ID');
            return;
        }
        
        isDriverLoggedIn = true;
        if (driverLogin) driverLogin.classList.add('hidden');
        if (driverControls) driverControls.classList.remove('hidden');
        
        // Update driver stats
        const driverPassengers = document.getElementById('driverPassengers');
        const driverRoute = document.getElementById('driverRoute');
        if (driverPassengers) driverPassengers.textContent = '0';
        if (driverRoute) driverRoute.textContent = 'PB001';
        
        showNotification('Driver logged in successfully');
    });
    
    const startTrip = document.getElementById('startTrip');
    if (startTrip) {
        startTrip.addEventListener('click', () => {
            showNotification('Trip started');
        });
    }
    
    const endTrip = document.getElementById('endTrip');
    if (endTrip) {
        endTrip.addEventListener('click', () => {
            showNotification('Trip ended');
        });
    }
    
    const updatePassengers = document.getElementById('updatePassengers');
    if (updatePassengers) {
        updatePassengers.addEventListener('click', () => {
            const count = prompt('Enter current passenger count:');
            if (count) {
                const driverPassengers = document.getElementById('driverPassengers');
                if (driverPassengers) driverPassengers.textContent = count;
                showNotification('Passenger count updated');
            }
        });
    }
    
    const driverSOS = document.getElementById('driverSOS');
    if (driverSOS) {
        driverSOS.addEventListener('click', () => {
            showSOS();
        });
    }
}

// Emergency SOS System
function initializeSOS() {
    const emergencySOSBtn = document.getElementById('emergencySOS');
    const sosModal = document.getElementById('sosModal');
    const sosClose = document.getElementById('sosClose');
    
    if (emergencySOSBtn) {
        emergencySOSBtn.addEventListener('click', showSOS);
    }
    
    if (sosClose) {
        sosClose.addEventListener('click', () => {
            if (sosModal) sosModal.classList.add('hidden');
        });
    }
    
    document.querySelectorAll('.emergency-type').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const type = e.target.dataset.type;
            handleEmergency(type);
        });
    });
}

function showSOS() {
    const sosModal = document.getElementById('sosModal');
    if (sosModal) {
        sosModal.classList.remove('hidden');
    }
}

function handleEmergency(type) {
    const sosStatus = document.getElementById('sosStatus');
    const sosLocation = document.getElementById('sosLocation');
    
    if (sosLocation) {
        sosLocation.textContent = 'Punjab, India (31.1471° N, 75.3412° E)';
    }
    
    if (sosStatus) {
        sosStatus.classList.remove('hidden');
    }
    
    // Hide emergency types
    const emergencyTypes = document.querySelector('.emergency-types');
    if (emergencyTypes) {
        emergencyTypes.style.display = 'none';
    }
    
    showNotification(translations[currentLanguage].emergencyAlert);
    
    // Auto-close after 3 seconds
    setTimeout(() => {
        const sosModal = document.getElementById('sosModal');
        if (sosModal) sosModal.classList.add('hidden');
        if (emergencyTypes) emergencyTypes.style.display = 'grid';
        if (sosStatus) sosStatus.classList.add('hidden');
    }, 3000);
}

// Accessibility features
function initializeAccessibility() {
    const accessibilityToggle = document.getElementById('accessibilityToggle');
    const accessibilityPanel = document.getElementById('accessibilityPanel');
    
    if (accessibilityToggle && accessibilityPanel) {
        accessibilityToggle.addEventListener('click', () => {
            accessibilityPanel.classList.toggle('hidden');
        });
    }
    
    const highContrastToggle = document.getElementById('highContrastToggle');
    if (highContrastToggle) {
        highContrastToggle.addEventListener('click', () => {
            document.body.classList.toggle('high-contrast');
        });
    }
    
    const fontSizeIncrease = document.getElementById('fontSizeIncrease');
    if (fontSizeIncrease) {
        fontSizeIncrease.addEventListener('click', () => {
            document.body.classList.add('large-font');
        });
    }
    
    const fontSizeDecrease = document.getElementById('fontSizeDecrease');
    if (fontSizeDecrease) {
        fontSizeDecrease.addEventListener('click', () => {
            document.body.classList.remove('large-font');
        });
    }
    
    const darkModeToggle = document.getElementById('darkModeToggle');
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            document.documentElement.toggleAttribute('data-color-scheme');
            const isDark = document.documentElement.hasAttribute('data-color-scheme');
            document.documentElement.setAttribute('data-color-scheme', isDark ? 'dark' : 'light');
        });
    }
}

// Real-time updates simulation
function startRealTimeUpdates() {
    setInterval(() => {
        // Simulate bus movement and passenger updates
        appData.buses.forEach(bus => {
            // Small random movements
            bus.lat += (Math.random() - 0.5) * 0.001;
            bus.lng += (Math.random() - 0.5) * 0.001;
            
            // Update passenger count occasionally
            if (Math.random() < 0.1) {
                bus.passengers = Math.max(0, Math.min(bus.capacity, bus.passengers + Math.floor(Math.random() * 6) - 3));
            }
            
            // Update ETA
            if (Math.random() < 0.2) {
                bus.eta = Math.max(1, bus.eta + Math.floor(Math.random() * 6) - 3);
            }
        });
        
        updateBusMarkers();
        updateBusList();
        updateStats();
        updateSMSPreview();
    }, 5000); // Update every 5 seconds
}

function updateStats() {
    const totalPassengers = appData.buses.reduce((sum, bus) => sum + bus.passengers, 0);
    appData.systemStats.livePassengers = totalPassengers;
    
    const activeRoutesEl = document.getElementById('activeRoutes');
    const livePassengersEl = document.getElementById('livePassengers');
    const heritageRoutesEl = document.getElementById('heritageRoutes');
    const systemHealthEl = document.getElementById('systemHealth');
    
    if (activeRoutesEl) activeRoutesEl.textContent = appData.systemStats.activeRoutes;
    if (livePassengersEl) livePassengersEl.textContent = appData.systemStats.livePassengers;
    if (heritageRoutesEl) heritageRoutesEl.textContent = appData.systemStats.heritageRoutes;
    if (systemHealthEl) systemHealthEl.textContent = appData.systemStats.systemHealth;
}

function updateLanguage() {
    // Update quick questions in chatbot
    updateQuickQuestions();
    
    // Update SMS preview
    updateSMSPreview();
    
    // Update any other language-dependent content
    showNotification(translations[currentLanguage].welcome);
}

function showNotification(message) {
    // Create a simple notification system
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--color-success);
        color: white;
        padding: 16px;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 9999;
        max-width: 300px;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}