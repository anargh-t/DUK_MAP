document.addEventListener("DOMContentLoaded", () => {
    const svgContainer = document.getElementById("svgContainer");
    const svgWrapper = document.getElementById("svgWrapper");
    const modal = document.getElementById("roomModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalDetails = document.getElementById("modalDetails");
    const closeModal = document.getElementById("closeModal");
    const floorSelect = document.getElementById("floorSelect");
    const searchBar = document.getElementById("searchBar");
    const tipsModal = document.getElementById("tipsModal");
    const closeTipsModal = document.getElementById("closeTipsModal");

    let zoomLevel = 1;
    let panX = 0, panY = 0;
    let isPanning = false;
    let startX, startY;
    let searchTimeout;

    // Load SVG 
    function loadSVG(filePath) {
        fetch("svg/" + filePath)
            .then(res => res.text())
            .then(svgData => {
                svgContainer.innerHTML = svgData;

                const svg = svgContainer.querySelector("svg");
                svg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomLevel})`;

                // Room click logic with fun effects
                const rooms = svg.querySelectorAll(".room");
                rooms.forEach(room => {
                    room.addEventListener("click", () => {
                        openModal(room.id);
                        // Add fun click effect
                        room.style.transform = "scale(1.1)";
                        setTimeout(() => {
                            room.style.transform = "scale(1)";
                        }, 200);
                    });
                });

                //  Enable Zooming with fun effects
                svgWrapper.addEventListener("wheel", (e) => {
                    e.preventDefault();
                    if (e.deltaY < 0) zoomLevel *= 1.1;
                    else zoomLevel /= 1.1;
                    zoomLevel = Math.min(Math.max(zoomLevel, 0.5), 5); // clamp between 0.5x and 5x
                    svg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomLevel})`;
                    
                    // Add zoom effect animation
                    svgWrapper.style.transform = "scale(1.02)";
                    setTimeout(() => {
                        svgWrapper.style.transform = "scale(1)";
                    }, 150);
                });

                //  Enable Panning (dragging) 
                svgWrapper.addEventListener("mousedown", (e) => {
                    isPanning = true;
                    startX = e.clientX - panX;
                    startY = e.clientY - panY;
                    svgWrapper.style.cursor = "grabbing";
                });

                svgWrapper.addEventListener("mousemove", (e) => {
                    if (!isPanning) return;
                    panX = e.clientX - startX;
                    panY = e.clientY - startY;
                    svg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomLevel})`;
                });

                svgWrapper.addEventListener("mouseup", () => {
                    isPanning = false;
                    svgWrapper.style.cursor = "grab";
                });
                svgWrapper.addEventListener("mouseleave", () => {
                    isPanning = false;
                    svgWrapper.style.cursor = "grab";
                });

                //  Mobile pinch zoom support 
                let lastDistance = null;
                svgWrapper.addEventListener("touchmove", (e) => {
                    if (e.touches.length === 2) {
                        const dx = e.touches[0].clientX - e.touches[1].clientX;
                        const dy = e.touches[0].clientY - e.touches[1].clientY;
                        const distance = Math.sqrt(dx * dx + dy * dy);

                        if (lastDistance) {
                            if (distance > lastDistance) zoomLevel *= 1.05;
                            else zoomLevel /= 1.05;
                            zoomLevel = Math.min(Math.max(zoomLevel, 0.5), 5);
                            svg.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomLevel})`;
                        }
                        lastDistance = distance;
                    }
                });

                svgWrapper.addEventListener("touchend", () => lastDistance = null);

                // Add fun hover effects for rooms
                rooms.forEach(room => {
                    room.addEventListener("mouseenter", () => {
                        room.style.filter = "drop-shadow(0 0 10px #667eea)";
                    });
                    
                    room.addEventListener("mouseleave", () => {
                        room.style.filter = "";
                    });
                });
            })
            .catch(err => console.error("Error loading SVG:", err));
    }

    //  Modal logic with enhanced styling
    function openModal(roomId) {
        const data = roomData[roomId];
        if (data) {
            modalTitle.textContent = `📍 Room ${data.number}`;
            modalDetails.innerHTML = `
                <div class="room-info">
                    <p><strong>👨‍🏫 Professor:</strong> ${data.professor}</p>
                    <p><strong>🏫 Faculty:</strong> ${data.faculty}</p>
                    <p><strong>📧 Email:</strong> ${data.email}</p>
                    <p><strong>📝 Description:</strong> ${data.description}</p>
                </div>
                <div class="room-actions">
                    <button class="action-btn" onclick="highlightRoom('${roomId}')">🎯 Highlight Room</button>
                    <button class="action-btn" onclick="resetRoomHighlight()">🔄 Reset</button>
                </div>
            `;
        } else {
            modalTitle.textContent = `❓ Room: ${roomId}`;
            modalDetails.innerHTML = `
                <p>No data available for this room.</p>
                <p>💡 Try searching for a different room number!</p>
            `;
        }
        modal.style.display = "block";
    }

    // Enhanced search with fun effects
    function enhancedSearch(query) {
        const rooms = svgContainer.querySelectorAll("svg .room");
        let foundRooms = 0;
        
        rooms.forEach(room => {
            if (room.id.toLowerCase().includes(query.toLowerCase()) && query !== "") {
                room.classList.add("pulse");
                room.style.fill = "#ffd700";
                foundRooms++;
                
                // Remove pulse after animation
                setTimeout(() => room.classList.remove("pulse"), 2000);
            } else {
                room.style.fill = "";
            }
        });

        // Show search result feedback
        if (query !== "") {
            showSearchFeedback(foundRooms, query);
        }
    }

    // Show search feedback
    function showSearchFeedback(count, query) {
        const feedback = document.createElement('div');
        feedback.className = 'search-feedback';
        feedback.innerHTML = `
            <div class="feedback-content">
                <span>🔍 Found ${count} room${count !== 1 ? 's' : ''} matching "${query}"</span>
                <button onclick="this.parentElement.parentElement.remove()">✕</button>
            </div>
        `;
        
        // Remove existing feedback
        const existing = document.querySelector('.search-feedback');
        if (existing) existing.remove();
        
        document.body.appendChild(feedback);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            if (feedback.parentElement) {
                feedback.remove();
            }
        }, 3000);
    }

    // Map Control Functions
    function resetZoom() {
        zoomLevel = 1;
        panX = 0;
        panY = 0;
        const svg = svgContainer.querySelector("svg");
        if (svg) {
            svg.style.transform = `translate(0px, 0px) scale(1)`;
            
            // Add fun reset effect
            svgWrapper.style.transform = "scale(0.95)";
            setTimeout(() => {
                svgWrapper.style.transform = "scale(1)";
            }, 200);
        }
    }

    function toggleFullscreen() {
        if (!document.fullscreenElement) {
            svgWrapper.requestFullscreen().catch(err => {
                console.log('Error attempting to enable fullscreen:', err);
            });
        } else {
            document.exitFullscreen();
        }
    }

    function showMapLegend() {
        const legendContent = `
            <h3>📋 Campus Map Legend</h3>
            <div class="legend-items">
                <div class="legend-item">
                    <span class="legend-color" style="background: #e3f2fd;"></span>
                    <span>Classrooms & Labs</span>
                </div>
                <div class="legend-item">
                    <span class="legend-color" style="background: #f3e5f5;"></span>
                    <span>Administrative Offices</span>
                </div>
                <div class="legend-item">
                    <span class="legend-color" style="background: #e8f5e8;"></span>
                    <span>Common Areas</span>
                </div>
                <div class="legend-item">
                    <span class="legend-color" style="background: #fff3e0;"></span>
                    <span>Research Centers</span>
                </div>
            </div>
            <p><strong>💡 Tip:</strong> Click on any room to see details!</p>
            <p><strong>🔍 Search:</strong> Type room numbers to find them quickly!</p>
        `;
        
        // Create a temporary modal for the legend
        const legendModal = document.createElement('div');
        legendModal.className = 'modal';
        legendModal.style.display = 'block';
        legendModal.innerHTML = `
            <div class="modal-content">
                <span class="close-btn" onclick="this.parentElement.parentElement.remove()">&times;</span>
                ${legendContent}
            </div>
        `;
        document.body.appendChild(legendModal);
    }

    function showMapTips() {
        tipsModal.style.display = "block";
    }

    // Utility Functions
    function scrollToMap() {
        document.querySelector('.map-container').scrollIntoView({ 
            behavior: 'smooth' 
        });
    }

    // Room highlighting functions
    function highlightRoom(roomId) {
        const room = document.querySelector(`#${roomId}`);
        if (room) {
            room.classList.add("pulse");
            room.style.fill = "#ffd700";
            room.style.stroke = "#ff6b6b";
            room.style.strokeWidth = "3px";
        }
    }

    function resetRoomHighlight() {
        const rooms = document.querySelectorAll(".room");
        rooms.forEach(room => {
            room.style.fill = "";
            room.style.stroke = "";
            room.style.strokeWidth = "";
        });
    }

    // Event Listeners
    closeModal.addEventListener("click", () => modal.style.display = "none");
    window.addEventListener("click", (e) => { if (e.target === modal) modal.style.display = "none"; });

    closeTipsModal.addEventListener("click", () => tipsModal.style.display = "none");
    window.addEventListener("click", (e) => { if (e.target === tipsModal) tipsModal.style.display = "none"; });

    floorSelect.addEventListener("change", function () {
        loadSVG(this.value);
    });

    // Enhanced search with debouncing
    searchBar.addEventListener("input", function () {
        const query = this.value;
        
        // Clear previous timeout
        clearTimeout(searchTimeout);
        
        // Set new timeout for search
        searchTimeout = setTimeout(() => {
            enhancedSearch(query);
        }, 300);
    });

    // Make functions globally available
    window.resetZoom = resetZoom;
    window.toggleFullscreen = toggleFullscreen;
    window.showMapLegend = showMapLegend;
    window.showMapTips = showMapTips;
    window.scrollToMap = scrollToMap;
    window.highlightRoom = highlightRoom;
    window.resetRoomHighlight = resetRoomHighlight;

    // Initial load
    loadSVG("ground-floor.svg");
});
