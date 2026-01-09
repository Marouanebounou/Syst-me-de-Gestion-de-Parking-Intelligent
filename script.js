
const totalSlots = 20;
const firstHourPrice = 5;
const afterFirstHourPrice = 3;
let parkingSlot = [] ;
let parkedVehicles = JSON.parse(localStorage.getItem("parkedVehicles")) || [];

const gridContainer = document.getElementById('parking-grid');
const entryForm = document.getElementById('entry-form');
const messageBox = document.getElementById('message-box');
const vehicleListBody = document.getElementById('vehicle-list-body');

function initPark(){
    if (localStorage.getItem("parkingSlot") == null) {
        parkingSlot = []
        for (let i = 1; i <= totalSlots; i++) {
            parkingSlot.push({
                number: i,
                occupied: false
            });
        }
        localStorage.setItem(
            "parkingSlot",
            JSON.stringify(parkingSlot)
        );
    }else{
        parkingSlot = JSON.parse(localStorage.getItem("parkingSlot")) || []
    }
    renderGrid()
    renderVehicleList()
}

function renderGrid(){
    gridContainer.innerHTML = ''
    parkingSlot.forEach(slot=>{
        const slotDiv = document.createElement("div")
        const colorClass = slot.occupied ? "red" : "green"
        const statusText = slot.occupied ? "Occupe" : "Libre"

        const vehicle = parkedVehicles.find(v => v.slotNumber === slot.number)
        const plateText = vehicle ? vehicle.plateNumber : ''
      
        slotDiv.className = `p-4 rounded-lg bg-${colorClass}-50 border-2 border-${colorClass}-200 text-center transition`;

        slotDiv.innerHTML = `
            <span class="block text-2xl font-bold text-${colorClass}-700">P-${slot.number.toString().padStart(2, '0')}</span>
            <span class="text-xs text-${colorClass}-600 font-semibold uppercase">${statusText}</span>
            ${plateText ? `<span class="text-xs text-gray-600 mt-1 block font-mono font-bold">${plateText}</span>` : ''}
        `;

        gridContainer.appendChild(slotDiv)
    })
}

entryForm.addEventListener('submit' , (e) => {
    if (localStorage.getItem("parkedVehicles") == null) {
        localStorage.setItem("parkedVehicles" , JSON.stringify(parkedVehicles))
    }else{
        parkedVehicles = JSON.parse(localStorage.getItem("parkedVehicles")) || []
    }
    e.preventDefault()
    const plateInput = document.getElementById('plate-number');
    const typeInput = document.getElementById('vehicle-type');

    const plate = plateInput.value.trim().toUpperCase()
    const type = typeInput.value;

    if (parkedVehicles.some(v=> v.plateNumber === plate)) {
        showMessage(`Le véhicule ${plate} est déjà dans le parking!`, 'error');
        return;
    }
    
    const availableSlot = parkingSlot.find(slot => !slot.occupied);
    

    if(!availableSlot){
        showMessage('Le parking est complet !', 'error');
        return;
    }

    const newVehicle = {
        type : type,
        plateNumber : plate,
        slot : availableSlot.number,
        entryTime : new Date()
    }

    parkedVehicles.push(newVehicle)
    
    availableSlot.occupied = true;
    showMessage(`Véhicule ${plate} ajouté à la place P-${availableSlot.number}`, 'success');
    entryForm.reset()
    localStorage.setItem("parkingSlot" , JSON.stringify(parkingSlot))
    localStorage.setItem("parkedVehicles" , JSON.stringify(parkedVehicles))
    renderGrid()
    renderVehicleList()
})

function showMessage(text, type) {
    messageBox.textContent = text;
    messageBox.className = type === 'error' 
        ? 'p-3 rounded-lg text-sm bg-red-100 text-red-700 mb-4 block'
        : 'p-3 rounded-lg text-sm bg-green-100 text-green-700 mb-4 block';
    messageBox.classList.remove('hidden');
    setTimeout(() => messageBox.classList.add('hidden'), 3000);
}

function renderVehicleList(){
    vehicleListBody.innerHTML = ''
    parkedVehicles = JSON.parse(localStorage.getItem("parkedVehicles"))
    
    if (parkedVehicles.length === 0) {
        document.getElementById('empty-message').classList.remove('hidden');
        return;
    }
    document.getElementById('empty-message').classList.add('hidden');
    parkedVehicles.forEach(v => {
        const row = document.createElement('tr')
        row.className = 'hover:bg-gray-50 transition border-b border-gray-100';
        const entryDate = new Date(v.entryDate)
        const timeString = entryDate.toLocaleTimeString();
        row.innerHTML = `
            <td class="px-6 py-4 font-bold text-indigo-600">P-${v.slot}</td>
            <td class="px-6 py-4 font-mono font-medium">${v.plateNumber}</td>
            <td class="px-6 py-4 capitalize"><span class="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">${v.type}</span></td>
            <td class="px-6 py-4">${timeString}</td>
            <td class="px-6 py-4 text-right">
                <button onclick="handleExit('${v.plateNumber}')" class="text-red-500 hover:text-white hover:bg-red-500 border border-red-500 px-3 py-1 rounded transition text-xs font-semibold">
                    <i class="fa-solid fa-right-from-bracket mr-1"></i> Sortie
                </button>
            </td>
        `;
        
        vehicleListBody.appendChild(row);

    })
}

window.handleExit = function(plateNumber){
    parkedVehicles = JSON.parse(localStorage.getItem("parkedVehicles"))
    const vehicleIndex = parkedVehicles.findIndex(v=>v.plateNumber === plateNumber)
    if(vehicleIndex == -1)
        return
    const vehicle = parkedVehicles[vehicleIndex]
    const exitTime = new Date()
    
    const duration = exitTime - new Date(vehicle.entryTime)
    
    
    const durationHoure = Math.ceil(duration / (1000 * 60 * 60 ))
    
    let cost = 0

    if(durationHoure <= 1){
        cost = firstHourPrice
    }else{
        cost = firstHourPrice + ((durationHoure - 1) * afterFirstHourPrice)
    }
    showRecipe(vehicle , cost , durationHoure)
    
}

function showRecipe(vehicle , cost , duration){
    parkedVehicles = JSON.parse(localStorage.getItem("parkedVehicles"))
    const modal = document.getElementById('receipt-modal');
    document.getElementById('receipt-plate').textContent = vehicle.plateNumber;
    document.getElementById('receipt-duration').textContent = `${duration}h`;
    document.getElementById('receipt-amount').textContent = `${cost} MAD`;
    
    modal.classList.remove('hidden');

    const confirmBtn = document.getElementById('confirm-payment');

    const newBtn = confirmBtn.cloneNode(true)
    confirmBtn.parentNode.replaceChild(newBtn, confirmBtn);
    newBtn.addEventListener('click', () => {
        finalizeExit(vehicle);
        modal.classList.add('hidden');
    });
    document.getElementById('close-modal').onclick = () => modal.classList.add('hidden');
}

function finalizeExit(vehicle){
    parkedVehicles = JSON.parse(localStorage.getItem("parkedVehicles"))
    const slot = parkingSlot.find(s => s.number === vehicle.slot);
    
    if (slot) slot.occupied = false;
    parkedVehicles = parkedVehicles.filter(v => v.plateNumber !== vehicle.plateNumber);
    localStorage.setItem("parkingSlot", JSON.stringify(parkingSlot))
    localStorage.setItem("parkedVehicles" , JSON.stringify(parkedVehicles))
    renderGrid();
    renderVehicleList();
    showMessage(`Paiement confirmé. Véhicule ${vehicle.plateNumber} est sorti.`, 'success');
}

document.addEventListener('DOMContentLoaded' , initPark)





