document.addEventListener('DOMContentLoaded', () => {
    // --- MODEL: Data structure and core logic ---
    let hotelRooms = [];

    const generateHotelData = () => {
        hotelRooms = [];
        // Floors 1-9
        for (let floor = 1; floor <= 9; floor++) {
            for (let roomNum = 1; roomNum <= 10; roomNum++) {
                hotelRooms.push({
                    id: floor * 100 + roomNum,
                    floor: floor,
                    position: roomNum, // Position from lift/stairs
                    isBooked: false,
                });
            }
        }
        // Floor 10
        for (let roomNum = 1; roomNum <= 7; roomNum++) {
            hotelRooms.push({
                id: 1000 + roomNum,
                floor: 10,
                position: roomNum,
                isBooked: false,
            });
        }
    };

    const getRoomById = (roomId) => hotelRooms.find(room => room.id === roomId);

    const calculateTravelTime = (roomA, roomB) => {
        const verticalTravel = Math.abs(roomA.floor - roomB.floor) * 2;
        const horizontalTravel = Math.abs(roomA.position - roomB.position);
        return verticalTravel + horizontalTravel;
    };
    
    // The main booking algorithm
    const findBestRooms = (numRooms) => {
        const availableRooms = hotelRooms.filter(room => !room.isBooked);
        if (availableRooms.length < numRooms) return null;

        let bestOption = {
            rooms: [],
            travelTime: Infinity,
            isSingleFloor: false
        };

        // --- Priority 1 & 2: Try to book on a single floor first ---
        const floors = [...new Set(availableRooms.map(r => r.floor))];
        for (const floor of floors) {
            const availableOnFloor = availableRooms
                .filter(r => r.floor === floor)
                .sort((a, b) => a.position - b.position);

            if (availableOnFloor.length >= numRooms) {
                // Use a sliding window to find the most compact group
                for (let i = 0; i <= availableOnFloor.length - numRooms; i++) {
                    const currentGroup = availableOnFloor.slice(i, i + numRooms);
                    const travelTime = currentGroup[numRooms - 1].position - currentGroup[0].position;
                    if (travelTime < bestOption.travelTime) {
                        bestOption = { rooms: currentGroup.map(r => r.id), travelTime, isSingleFloor: true };
                    }
                }
            }
        }
        
        // If a single-floor option was found, we are done with searching.
        if (bestOption.isSingleFloor) {
            return bestOption;
        }

        // --- Priority 3: If not available on one floor, find the best multi-floor option ---
        // Heuristic: start with each available room and find its N-1 closest neighbors
        for (const startRoom of availableRooms) {
            // Sort all other available rooms by their distance from the startRoom
            const neighbors = availableRooms
                .filter(r => r.id !== startRoom.id)
                .sort((a, b) => calculateTravelTime(startRoom, a) - calculateTravelTime(startRoom, b));

            const currentGroup = [startRoom, ...neighbors.slice(0, numRooms - 1)];
            
            // Find the maximum travel time within this new group (between the two most distant rooms)
            let maxTravelTimeInGroup = 0;
            for (let i = 0; i < currentGroup.length; i++) {
                for (let j = i + 1; j < currentGroup.length; j++) {
                    const time = calculateTravelTime(currentGroup[i], currentGroup[j]);
                    if (time > maxTravelTimeInGroup) {
                        maxTravelTimeInGroup = time;
                    }
                }
            }

            if (maxTravelTimeInGroup < bestOption.travelTime) {
                 bestOption = { rooms: currentGroup.map(r => r.id), travelTime: maxTravelTimeInGroup, isSingleFloor: false };
            }
        }

        return bestOption.rooms.length > 0 ? bestOption : null;
    };


    // --- VIEW: Rendering and UI updates ---

    const renderHotelLayout = (selectedRoomIds = []) => {
        const layoutContainer = document.getElementById('hotel-layout');
        layoutContainer.innerHTML = '';

        const floors = {};
        hotelRooms.forEach(room => {
            if (!floors[room.floor]) {
                floors[room.floor] = [];
            }
            floors[room.floor].push(room);
        });

        Object.keys(floors).sort((a,b) => a-b).forEach(floorNum => {
            const floorDiv = document.createElement('div');
            floorDiv.className = 'floor';
            
            floors[floorNum].sort((a,b) => a.position - b.position).forEach(room => {
                const roomDiv = document.createElement('div');
                roomDiv.className = 'room';
                roomDiv.textContent = room.id;
                
                if (selectedRoomIds.includes(room.id)) {
                    roomDiv.classList.add('selected');
                } else if (room.isBooked) {
                    roomDiv.classList.add('booked');
                } else {
                    roomDiv.classList.add('available');
                }
                floorDiv.appendChild(roomDiv);
            });
            layoutContainer.appendChild(floorDiv);
        });
    };
    
    const updateResult = (message, isError = false) => {
        const resultDiv = document.getElementById('booking-result');
        resultDiv.innerHTML = `<p style="color: ${isError ? '#dc3545' : '#333'}">${message}</p>`;
    };


    // --- CONTROLLER: Event handling ---

    const handleBook = () => {
        const input = document.getElementById('num-of-rooms');
        const numRooms = parseInt(input.value, 10);

        if (isNaN(numRooms) || numRooms < 1 || numRooms > 5) {
            updateResult("Please enter a valid number of rooms (1-5).", true);
            return;
        }

        const bestBooking = findBestRooms(numRooms);

        if (bestBooking) {
            bestBooking.rooms.forEach(roomId => {
                const room = getRoomById(roomId);
                if (room) room.isBooked = true;
            });
            renderHotelLayout(bestBooking.rooms);
            const roomList = bestBooking.rooms.join(', ');
            updateResult(`<b>Success!</b> Booked ${numRooms} room(s): ${roomList}.<br>Max travel time within booking: ${bestBooking.travelTime} minutes.`);
        } else {
            updateResult(`Sorry, unable to find a suitable block of ${numRooms} rooms.`, true);
        }
        input.value = '';
    };

    const handleReset = () => {
        generateHotelData();
        renderHotelLayout();
        updateResult("Hotel has been reset. All rooms are now available.");
    };

    const handleRandom = () => {
        handleReset(); // Start with a clean slate
        const numToBook = Math.floor(Math.random() * (hotelRooms.length / 2)) + 5; // Book a random number of rooms
        
        for (let i = 0; i < numToBook; i++) {
            const availableRooms = hotelRooms.filter(r => !r.isBooked);
            if (availableRooms.length === 0) break;
            const randomIndex = Math.floor(Math.random() * availableRooms.length);
            availableRooms[randomIndex].isBooked = true;
        }
        renderHotelLayout();
        updateResult(`Generated random occupancy. ${hotelRooms.filter(r => r.isBooked).length} rooms are now booked.`);
    };

    // --- INITIALIZATION ---
    document.getElementById('book-btn').addEventListener('click', handleBook);
    document.getElementById('reset-btn').addEventListener('click', handleReset);
    document.getElementById('random-btn').addEventListener('click', handleRandom);

    handleReset(); // Initial setup
});