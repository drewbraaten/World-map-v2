// YouTube Video Data
let videos = [];

// Google Maps Configuration
let map;
let markers = [];
let youtubeApiKey = "YOUR_YOUTUBE_API_KEY"; // Replace with your API key

// Load videos from CSV file (robust parsing with PapaParse if available)
async function loadVideos() {
    try {
        const response = await fetch('Videos  - version 4.csv');
        const csvText = await response.text();
        let parsed = [];
        if (window.Papa) {
            parsed = Papa.parse(csvText, { header: true, skipEmptyLines: true }).data;
        } else {
            // Fallback: basic parsing (may break on quoted commas)
            const lines = csvText.trim().split('\n');
            parsed = lines.slice(1).map(line => {
                const [title, url, latitude, longitude] = line.split(',');
                return { Title: title, URL: url, Latitude: latitude, Longitude: longitude };
            });
        }
        videos = parsed.map((row, index) => ({
            id: index + 1,
            title: row.Title,
            latitude: parseFloat(row.Latitude),
            longitude: parseFloat(row.Longitude),
            youtubeUrl: row.URL,
            youtubeId: extractYoutubeId(row.URL)
        }));
        initMap();
    } catch (error) {
        console.error('Error loading videos:', error);
    }
}

// Extract YouTube ID from URL
function extractYoutubeId(url) {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
}

// Initialize the map
function initMap() {
    if (videos.length === 0) return;
    
    // Center on the average of all video locations
    const centerLat = videos.reduce((sum, v) => sum + v.latitude, 0) / videos.length;
    const centerLng = videos.reduce((sum, v) => sum + v.longitude, 0) / videos.length;

    map = new google.maps.Map(document.getElementById("map"), {
        zoom: 4,
        center: { lat: centerLat, lng: centerLng },
        mapTypeId: "roadmap"
    });

    // Add markers for each video
    videos.forEach((video) => {
        createMarker(video);
    });
}

// Create a marker for each video
function createMarker(video) {
    const marker = new google.maps.Marker({
        position: {
            lat: video.latitude,
            lng: video.longitude
        },
        map: map,
        title: video.title
    });

    // Add click event to show info window
    marker.addListener("click", () => {
        showInfoWindow(marker, video);
    });

    markers.push(marker);
}

// Show info window with video details
function showInfoWindow(marker, video) {
    // Create content with video thumbnail and info
    const infoContent = `
        <div class="info-window">
            <img src="https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg" alt="${video.title}" class="thumbnail">
            <div class="info-content">
                <h3>${video.title}</h3>
                <a href="${video.youtubeUrl}" target="_blank" class="youtube-btn">Watch on YouTube</a>
            </div>
        </div>
    `;

    const infoWindow = new google.maps.InfoWindow({
        content: infoContent,
        maxWidth: 300
    });

    // Close any other info windows
    closeAllInfoWindows();

    infoWindow.open(map, marker);
    currentInfoWindow = infoWindow;
}

let currentInfoWindow = null;

// Close all open info windows
function closeAllInfoWindows() {
    if (currentInfoWindow) {
        currentInfoWindow.close();
    }
}

// Load PapaParse from CDN if not present, then load videos
function ensurePapaParseAndLoad() {
    if (window.Papa) {
        loadVideos();
    } else {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/papaparse@5.4.1/papaparse.min.js';
        script.onload = loadVideos;
        document.head.appendChild(script);
    }
}

window.addEventListener("load", ensurePapaParseAndLoad);
