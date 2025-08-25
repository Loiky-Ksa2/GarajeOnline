document.addEventListener('DOMContentLoaded', () => {

    // Variables globales y selectores del DOM
    const productsContainer = document.getElementById('productsContainer');
    const searchInput = document.getElementById('searchInput');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const cartCountSpan = document.getElementById('cartCount');
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalSpan = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const processPaymentBtn = document.getElementById('processPaymentBtn');
    const quantityModalEl = document.getElementById('quantityModal');
    const cartModalEl = document.getElementById('cartModal');
    const paymentModalEl = document.getElementById('paymentModal');

    const quantityModal = new bootstrap.Modal(quantityModalEl);
    const paymentModal = new bootstrap.Modal(paymentModalEl);
    
    let vehiclesData = [];
    let cart = [];
    let currentVehicle = null;

    // --- CARGA DE DATOS ---
    const loadVehicles = async () => {
        try {
            loadingSpinner.style.display = 'flex';
            const response = await fetch('https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json');
            if (!response.ok) {
                throw new Error(`Error en la red: ${response.statusText}`);
            }
            vehiclesData = await response.json();
            displayVehicles(vehiclesData);
        } catch (error) {
            console.error('Error al cargar los vehículos:', error);
            productsContainer.innerHTML = `<p class="text-danger text-center">No se pudieron cargar los vehículos. Por favor, intente más tarde.</p>`;
        } finally {
            loadingSpinner.style.display = 'none';
        }
    };

    // --- MOSTRAR VEHÍCULOS ---
    const displayVehicles = (vehicles) => {
        productsContainer.innerHTML = '';
        if (vehicles.length === 0) {
            productsContainer.innerHTML = `<p class="text-center">No se encontraron vehículos que coincidan con la búsqueda.</p>`;
            return;
        }

        vehicles.forEach(vehicle => {
            const card = document.createElement('div');
            card.className = 'col-md-4 col-sm-6 mb-4';
            card.innerHTML = `
                <div class="card h-100">
                    <img src="${vehicle.imagen}" class="card-img-top" alt="${vehicle.marca} ${vehicle.modelo}" loading="lazy">
                    <div class="card-body">
                        <h5 class="card-title">${vehicle.marca} ${vehicle.modelo}</h5>
                        <p class="card-text text-muted">${vehicle.categoria}</p>
                        <p class="card-text">${vehicle.tipo.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').trim()}</p>
                        <p class="h4">€${vehicle.precio_venta.toLocaleString('es-ES')}</p>
                    </div>
                    <div class="card-footer bg-transparent border-top-0">
                         <button class="btn btn-primary w-100 addToCartBtn" data-codigo="${vehicle.codigo}">Añadir al Carrito</button>
                    </div>
                </div>
            `;
            productsContainer.appendChild(card);
        });
        addAddToCartListeners();
    };

    // --- FILTRADO DE VEHÍCULOS ---
    const filterVehicles = () => {
        const searchTerm = searchInput.value.toLowerCase().trim();
        const filteredVehicles = vehiclesData.filter(vehicle =>
            vehicle.marca.toLowerCase().includes(searchTerm) ||
            vehicle.modelo.toLowerCase().includes(searchTerm) ||
            vehicle.categoria.toLowerCase().includes(searchTerm)
        );
        displayVehicles(filteredVehicles);
    };

    // --- GESTIÓN DEL CARRITO ---
    const addAddToCartListeners = () => {
        const addToCartButtons = document.querySelectorAll('.addToCartBtn');
        addToCartButtons.forEach(button => {
            button.addEventListener('click', (event) => {
                const codigo = parseInt(event.target.dataset.codigo);
                const vehicleToAdd = vehiclesData.find(v => v.codigo === codigo);
                showQuantityModal(vehicleToAdd);
            });
        });
    };

    const showQuantityModal = (vehicle) => {
        currentVehicle = vehicle;
        const quantityInput = document.getElementById('quantityInput');
        quantityInput.value = 1;
        quantityModal.show();
    };

    const addItemToCart = (vehicle, quantity) => {
        if (!vehicle || quantity <= 0) return;

        const existingItem = cart.find(item => item.codigo === vehicle.codigo);
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            cart.push({ ...vehicle, quantity });
        }
        updateCartUI();
    };
    
    // Asignar evento al botón del modal de cantidad
    document.getElementById('addToCartBtn').addEventListener('click', () => {
        const quantityInput = document.getElementById('quantityInput');
        const quantity = parseInt(quantityInput.value);
        if (quantity > 0) {
            addItemToCart(currentVehicle, quantity);
            quantityModal.hide();
        } else {
            alert('Por favor, introduce una cantidad válida.');
        }
    });


    const updateCartUI = () => {
        cartItemsContainer.innerHTML = '';
        let total = 0;
        let totalItems = 0;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p>Tu carrito está vacío.</p>';
        } else {
            cart.forEach(item => {
                const subtotal = item.precio_venta * item.quantity;
                total += subtotal;
                totalItems += item.quantity;

                const cartItemElement = document.createElement('div');
                cartItemElement.className = 'cart-item';
                cartItemElement.innerHTML = `
                    <img src="${item.imagen}" alt="${item.marca} ${item.modelo}">
                    <div class="cart-item-details">
                        <h6>${item.marca} ${item.modelo}</h6>
                        <p>Cantidad: ${item.quantity} x €${item.precio_venta.toLocaleString('es-ES')}</p>
                    </div>
                    <div class="cart-item-subtotal">
                        €${subtotal.toLocaleString('es-ES')}
                    </div>
                `;
                cartItemsContainer.appendChild(cartItemElement);
            });
        }
        cartTotalSpan.textContent = `€${total.toLocaleString('es-ES')}`;
        cartCountSpan.textContent = totalItems;
        checkoutBtn.disabled = cart.length === 0;
    };

    // --- SIMULACIÓN DE PAGO Y FACTURA PDF ---
    checkoutBtn.addEventListener('click', () => {
        if (cart.length > 0) {
            const cartModalInstance = bootstrap.Modal.getInstance(cartModalEl);
            cartModalInstance.hide();
            paymentModal.show();
        }
    });

    processPaymentBtn.addEventListener('click', () => {
        const cardName = document.getElementById('cardName').value;
        if (!cardName) { // Simulación de validación simple
            alert('Por favor, completa los datos de pago.');
            return;
        }

        alert('Pago procesado con éxito. Se generará tu factura.');
        generateInvoice(cardName);
        cart = [];
        updateCartUI();
        document.getElementById('paymentForm').reset();
        paymentModal.hide();
    });

    const generateInvoice = (customerName) => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const date = new Date().toLocaleDateString('es-ES');
        let y = 20; // Posición vertical inicial

        doc.setFontSize(22);
        doc.text("Factura - GarageOnline", 105, y, { align: 'center' });
        y += 15;

        doc.setFontSize(12);
        doc.text(`Fecha: ${date}`, 20, y);
        doc.text(`Cliente: ${customerName}`, 20, y + 7);
        y += 20;

        doc.setFontSize(14);
        doc.text("Detalles de la Compra:", 20, y);
        y += 10;
        
        doc.setFontSize(10);
        doc.text("Descripción", 20, y);
        doc.text("Cantidad", 120, y);
        doc.text("Subtotal", 170, y);
        y += 5;
        doc.line(20, y, 190, y); // Línea separadora
        y += 5;
        
        let total = 0;
        cart.forEach(item => {
            const subtotal = item.precio_venta * item.quantity;
            total += subtotal;
            const description = `${item.marca} ${item.modelo}`;
            doc.text(description, 20, y);
            doc.text(item.quantity.toString(), 125, y);
            doc.text(`€${subtotal.toLocaleString('es-ES')}`, 170, y);
            y += 7;
        });

        y += 5;
        doc.line(20, y, 190, y);
        y += 10;
        
        doc.setFontSize(16);
        doc.text(`Total a Pagar: €${total.toLocaleString('es-ES')}`, 190, y, { align: 'right' });

        doc.save(`factura-garageonline-${Date.now()}.pdf`);
    };

    // --- INICIALIZACIÓN Y EVENT LISTENERS ---
    searchInput.addEventListener('input', filterVehicles);
    loadVehicles();
});