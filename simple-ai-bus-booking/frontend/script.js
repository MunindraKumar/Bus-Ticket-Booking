const state = {
    token: null,
    user: null,
    selectedBus: null,
    seats: [],
    selectedSeats: [],
    bookingId: null,
};

const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authSection = document.getElementById('authSection');
const dashboardSection = document.getElementById('dashboardSection');
const logoutButton = document.getElementById('logoutButton');
const resultsList = document.getElementById('resultsList');
const seatSelectionSection = document.getElementById('seatSelectionSection');
const paymentSection = document.getElementById('paymentSection');
const historyList = document.getElementById('historyList');
const selectedBusLabel = document.getElementById('selectedBusLabel');
const selectedSeatsLabel = document.getElementById('selectedSeatsLabel');
const selectedTotalLabel = document.getElementById('selectedTotalLabel');
const payBusLabel = document.getElementById('payBusLabel');
const paySeatsLabel = document.getElementById('paySeatsLabel');
const payAmountLabel = document.getElementById('payAmountLabel');
const seatMap = document.getElementById('seatMap');
const searchForm = document.getElementById('searchForm');
const chatForm = document.getElementById('chatForm');
const chatWindow = document.getElementById('chatWindow');
const chatInput = document.getElementById('chatInput');
const toast = document.getElementById('toast');
const confirmBookingButton = document.getElementById('confirmBookingButton');
const payButton = document.getElementById('payButton');
const cancelSeatSelectionButton = document.getElementById('cancelSeatSelectionButton');
const loginEmail = document.getElementById('loginEmail');
const loginPassword = document.getElementById('loginPassword');
const registerFirstName = document.getElementById('registerFirstName');
const registerLastName = document.getElementById('registerLastName');
const registerEmail = document.getElementById('registerEmail');
const registerPhone = document.getElementById('registerPhone');
const registerPassword = document.getElementById('registerPassword');

const setView = () => {
    const loggedIn = Boolean(state.token);
    authSection.classList.toggle('hidden', loggedIn);
    dashboardSection.classList.toggle('hidden', !loggedIn);
    logoutButton.classList.toggle('hidden', !loggedIn);
};

const showToast = (message) => {
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2800);
};

const apiFetch = async (path, options = {}) => {
    const headers = options.headers || {};
    headers['Content-Type'] = 'application/json';
    if (state.token) {
        headers['Authorization'] = `Bearer ${state.token}`;
    }
    const response = await fetch(path, { ...options, headers });
    return response.json().then((data) => {
        if (!response.ok) {
            throw new Error(data.error || 'Server error');
        }
        return data;
    });
};

const updateHistory = async () => {
    try {
        const response = await apiFetch('/api/bookings');
        historyList.innerHTML = response.bookings.length
            ? response.bookings.map((booking) => `
                <div class="history-item">
                    <header>
                        <h3>${booking.booking_id}</h3>
                        <span>${booking.status}</span>
                    </header>
                    <div class="history-meta">
                        <p>${booking.journey_source} → ${booking.journey_destination}</p>
                        <p>${new Date(booking.journey_date).toLocaleDateString()}</p>
                        <p>Seats: ${booking.seats.join(', ')}</p>
                        <p>Total: ₹${booking.total_fare.toFixed(2)}</p>
                    </div>
                </div>`
            ).join('')
            : '<p>No bookings yet. Book your first ticket!</p>';
    } catch (error) {
        showToast(error.message);
    }
};

const clearBookingState = () => {
    state.selectedBus = null;
    state.seats = [];
    state.selectedSeats = [];
    state.bookingId = null;
    seatSelectionSection.classList.add('hidden');
    paymentSection.classList.add('hidden');
};

const renderSeatMap = () => {
    seatMap.innerHTML = '';
    seatSelectionSection.classList.toggle('hidden', !state.selectedBus);
    if (!state.selectedBus) return;

    seatMap.innerHTML = state.seats.map((seat) => {
        const classes = ['seat'];
        if (seat.status !== 'available') classes.push('booked');
        if (state.selectedSeats.includes(seat.seat_number)) classes.push('selected');
        return `<button class="${classes.join(' ')}" data-seat="${seat.seat_number}" ${seat.status !== 'available' ? 'disabled' : ''}>${seat.seat_number}</button>`;
    }).join('');

    selectedBusLabel.textContent = `${state.selectedBus.bus_name} • ${state.selectedBus.source} → ${state.selectedBus.destination}`;
    selectedSeatsLabel.textContent = state.selectedSeats.length ? state.selectedSeats.join(', ') : 'None';
    selectedTotalLabel.textContent = (state.selectedSeats.length * state.selectedBus.price).toFixed(2);
};

const showPayment = () => {
    if (!state.bookingId) return;
    paymentSection.classList.remove('hidden');
    payBusLabel.textContent = `${state.selectedBus.bus_name} (${state.selectedBus.source} → ${state.selectedBus.destination})`;
    paySeatsLabel.textContent = state.selectedSeats.join(', ');
    payAmountLabel.textContent = (state.selectedSeats.length * state.selectedBus.price).toFixed(2);
};

const loadSeats = async (bus) => {
    try {
        const response = await apiFetch(`/api/bus/${bus.id}/seats`);
        state.selectedBus = bus;
        state.seats = response.seats;
        state.selectedSeats = [];
        renderSeatMap();
    } catch (error) {
        showToast(error.message);
    }
};

const renderResults = (buses) => {
    resultsList.innerHTML = buses.length
        ? buses.map((bus) => `
            <div class="result-card">
              <header>
                <div>
                  <h3>${bus.bus_name}</h3>
                  <p>${bus.source} → ${bus.destination}</p>
                </div>
                <strong>₹${bus.price.toFixed(2)}</strong>
              </header>
              <div class="result-meta">
                <p>${bus.departure_time} • ${bus.arrival_time} • ${bus.duration}</p>
                <p>${bus.availableSeats} seats available</p>
                <p>Amenities: ${bus.amenities.join(', ')}</p>
                <button class="button" data-busid="${bus.id}">Choose seats</button>
              </div>
            </div>`
        ).join('')
        : '<p>No buses found. Try another route or date.</p>';
};

const setUserSession = (token, user) => {
    state.token = token;
    state.user = user;
    localStorage.setItem('busAppToken', token);
    localStorage.setItem('busAppUser', JSON.stringify(user));
    setView();
    updateHistory();
};

const restoreSession = () => {
    const token = localStorage.getItem('busAppToken');
    const user = JSON.parse(localStorage.getItem('busAppUser') || 'null');
    if (token && user) {
        state.token = token;
        state.user = user;
    }
    setView();
    if (state.token) updateHistory();
};

loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
});

registerTab.addEventListener('click', () => {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
});

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const body = {
            email: loginEmail.value,
            password: loginPassword.value,
        };
        const data = await apiFetch('/api/login', { method: 'POST', body: JSON.stringify(body) });
        setUserSession(data.token, data.user);
        showToast('Welcome back!');
        loginForm.reset();
    } catch (error) {
        showToast(error.message);
    }
});

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
        const body = {
            firstName: registerFirstName.value,
            lastName: registerLastName.value,
            email: registerEmail.value,
            phone: registerPhone.value,
            password: registerPassword.value,
        };
        await apiFetch('/api/register', { method: 'POST', body: JSON.stringify(body) });
        showToast('Account created. Please log in.');
        registerForm.reset();
        loginTab.click();
    } catch (error) {
        showToast(error.message);
    }
});

searchForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const source = document.getElementById('sourceInput').value;
    const destination = document.getElementById('destinationInput').value;
    const date = document.getElementById('dateInput').value;
    try {
        const response = await apiFetch(`/api/buses?source=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}&date=${encodeURIComponent(date)}`);
        renderResults(response.buses);
    } catch (error) {
        showToast(error.message);
    }
});

resultsList.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-busid]');
    if (!button) return;
    const busId = button.dataset.busid;
    const item = Array.from(resultsList.querySelectorAll('.result-card')).find((card) => card.querySelector(`button[data-busid="${busId}"]`));
    const title = item.querySelector('h3').textContent;
    const route = item.querySelector('p').textContent;
    const priceText = item.querySelector('strong').textContent.replace('₹', '');
    const bus = {
        id: Number(busId),
        bus_name: title,
        source: route.split(' → ')[0].trim(),
        destination: route.split(' → ')[1].trim(),
        price: Number(priceText),
    };
    loadSeats(bus);
});

seatMap.addEventListener('click', (event) => {
    const seatButton = event.target.closest('button[data-seat]');
    if (!seatButton || seatButton.disabled) return;
    const seatNumber = seatButton.dataset.seat;
    if (state.selectedSeats.includes(seatNumber)) {
        state.selectedSeats = state.selectedSeats.filter((seat) => seat !== seatNumber);
    } else {
        state.selectedSeats.push(seatNumber);
    }
    renderSeatMap();
});

confirmBookingButton.addEventListener('click', async () => {
    if (!state.selectedSeats.length) {
        showToast('Please select at least one seat.');
        return;
    }
    const passengerName = prompt('Enter passenger name');
    if (!passengerName) {
        showToast('Passenger name is required.');
        return;
    }
    try {
        const payload = {
            busId: state.selectedBus.id,
            seatNumbers: state.selectedSeats,
            passengerName,
        };
        const response = await apiFetch('/api/book', { method: 'POST', body: JSON.stringify(payload) });
        state.bookingId = response.bookingId;
        showToast('Booking created. Proceed to payment.');
        showPayment();
    } catch (error) {
        showToast(error.message);
    }
});

payButton.addEventListener('click', async () => {
    if (!state.bookingId) return;
    try {
        await apiFetch('/api/payment', { method: 'POST', body: JSON.stringify({ bookingId: state.bookingId }) });
        showToast('Payment completed! Booking confirmed.');
        state.selectedBus = null;
        state.selectedSeats = [];
        seatSelectionSection.classList.add('hidden');
        paymentSection.classList.add('hidden');
        updateHistory();
    } catch (error) {
        showToast(error.message);
    }
});

cancelSeatSelectionButton.addEventListener('click', () => {
    clearBookingState();
});

chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const message = chatInput.value.trim();
    if (!message) return;
    appendChatMessage(message, 'user');
    chatInput.value = '';
    try {
        const response = await apiFetch('/api/chat', { method: 'POST', body: JSON.stringify({ message }) });
        appendChatMessage(response.reply, 'bot');
    } catch (error) {
        appendChatMessage('Sorry, something went wrong. Please try again.', 'bot');
    }
});

const appendChatMessage = (text, role) => {
    const bubble = document.createElement('div');
    bubble.className = `chat-message ${role}`;
    bubble.textContent = text;
    chatWindow.appendChild(bubble);
    chatWindow.scrollTop = chatWindow.scrollHeight;
};

logoutButton.addEventListener('click', () => {
    state.token = null;
    state.user = null;
    localStorage.removeItem('busAppToken');
    localStorage.removeItem('busAppUser');
    clearBookingState();
    setView();
    showToast('You have logged out.');
});

window.addEventListener('DOMContentLoaded', () => {
    restoreSession();
    appendChatMessage('Hello! I am your travel assistant. Ask me about searching buses, seat booking, or payment.', 'bot');
});
