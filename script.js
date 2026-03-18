//*page animation *//
 

function createCraftSymbol() {
    const container = document.getElementById("sewing-container");

    const symbol = document.createElement("div");

    // Randomly choose needle or scissors
    const isNeedle = Math.random() < 0.5;

    if (isNeedle) {
        symbol.classList.add("sewing-symbol");
        symbol.textContent = "🪡";
    } else {
        symbol.classList.add("scissor-symbol");
        symbol.textContent = "✂️";
    }

    // Random position
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;

    // Random size
    const size = Math.random() * 1.5 + 1; // 1rem to 2.5rem

    symbol.style.left = x + "px";
    symbol.style.top = y + "px";
    symbol.style.fontSize = size + "rem";

    container.appendChild(symbol);

    // Remove after animation
    setTimeout(() => {
        symbol.remove();
    }, 8000);
}

// Create a new symbol every 1.2 seconds
setInterval(createCraftSymbol, 1200);



/*recycle symbol 
function createRecycleSymbol() {
    const container = document.getElementById("recycle-container");

    const symbol = document.createElement("div");
    symbol.classList.add("recycle-symbol");
    symbol.textContent = "♻️";

    // Random position anywhere on the screen
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;

    // Random size variation
    const size = Math.random() * 1.5 + 1; // between 1x and 2.5x

    symbol.style.left = x + "px";
    symbol.style.top = y + "px";
    symbol.style.fontSize = size + "rem";

    container.appendChild(symbol);

    // Remove after animation ends
    setTimeout(() => {
        symbol.remove();
    }, 8000);
}

// Create a new symbol every 1.2 seconds
setInterval(createRecycleSymbol, 1200);
*/





/// Simple in-memory order
let orderItems = [];
const shippingFlat = 8;
const emailRecipient = "thetwistedneedlestudio@gmail.com";

// DOM refs
const orderItemsTbody = document.getElementById("orderItems");
const cartTotalEl = document.getElementById("cartTotal");
const discountInput = document.getElementById("discountCode");
const shippingInput = document.getElementById("shipping");
const stripeBtn = document.getElementById("stripeBtn");

// Customer info
const custName = document.getElementById("custName");
const custEmail = document.getElementById("custEmail");
const custStreet = document.getElementById("custStreet");
const custCity = document.getElementById("custCity");
const custState = document.getElementById("custState");
const custZip = document.getElementById("custZip");

// Enable/disable checkout based on required fields
function validateCustomerInfo() {
  const fields = [custName, custEmail, custStreet, custCity, custState, custZip];
  const allFilled = fields.every(f => f.value.trim() !== "");
  stripeBtn.disabled = !allFilled;
  return allFilled;
}

[custName, custEmail, custStreet, custCity, custState, custZip].forEach(input => {
  input.addEventListener("input", validateCustomerInfo);
});

// Add to order buttons
document.querySelectorAll(".product").forEach(productEl => {
  const addBtn = productEl.querySelector(".addToOrderBtn");
  const styleSelect = productEl.querySelector(".styleSelect");
  const qtySelect = productEl.querySelector(".qtySelect");
  const confirmEl = productEl.querySelector(".add-confirmation");

  addBtn.addEventListener("click", () => {
    const name = productEl.dataset.name;
    const price = parseFloat(productEl.dataset.price);
    const style = styleSelect.value;
    const qty = parseInt(qtySelect.value, 10);

    // Add to orderItems
    orderItems.push({ name, price, style, qty });
    updateOrderTable();

    // Show confirmation
    confirmEl.textContent = "Added to your order ✔";
    confirmEl.style.opacity = "1";
    setTimeout(() => {
      confirmEl.style.opacity = "0";
    }, 1500);
  });
});

// Update order summary
function updateOrderTable() {
  orderItemsTbody.innerHTML = "";

  let subtotal = 0;

  orderItems.forEach((item, index) => {
    const row = document.createElement("tr");

    const itemCell = document.createElement("td");
    itemCell.textContent = item.name;

    const styleCell = document.createElement("td");
    styleCell.textContent = item.style;

    const qtyCell = document.createElement("td");
    qtyCell.textContent = item.qty;

    const priceCell = document.createElement("td");
    const lineTotal = item.price * item.qty;
    priceCell.textContent = `$${lineTotal.toFixed(2)}`;
    subtotal += lineTotal;

    const removeCell = document.createElement("td");
    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.className = "remove-btn";
    removeBtn.addEventListener("click", () => {
      orderItems.splice(index, 1);
      updateOrderTable();
    });
    removeCell.appendChild(removeBtn);

    row.appendChild(itemCell);
    row.appendChild(styleCell);
    row.appendChild(qtyCell);
    row.appendChild(priceCell);
    row.appendChild(removeCell);

    orderItemsTbody.appendChild(row);
  });

  // Simple discount logic (optional)
  let discount = 0;
  const code = discountInput.value.trim().toUpperCase();
  if (code === "TWISTED10") {
    discount = subtotal * 0.1;
  }

  const shipping = parseFloat(shippingInput.value) || shippingFlat;
  const total = subtotal - discount + shipping;
  cartTotalEl.textContent = `$${total.toFixed(2)}`;
}

// Recalculate when discount changes
discountInput.addEventListener("input", updateOrderTable);

// Initial
updateOrderTable();
validateCustomerInfo();

// PAYPAL
function buildOrderDescription() {
  if (orderItems.length === 0) return "Empty order";
  return orderItems
    .map(i => `${i.name} (${i.style}) x${i.qty}`)
    .join(", ");
}

paypal.Buttons({
  createOrder: function (data, actions) {
    if (!validateCustomerInfo()) {
      alert("Please fill in all required customer info before checking out.");
      return actions.reject();
    }
    if (orderItems.length === 0) {
      alert("Your order is empty.");
      return actions.reject();
    }

    const totalText = cartTotalEl.textContent.replace("$", "");
    const total = parseFloat(totalText);

    return actions.order.create({
      purchase_units: [{
        amount: {
          value: total.toFixed(2)
        },
        description: buildOrderDescription()
      }],
      payer: {
        email_address: custEmail.value
      }
    });
  },
  onApprove: function (data, actions) {
    return actions.order.capture().then(function (details) {
      alert("Thank you! Your PayPal order is complete.");
      // You could also send details + customer info to your email backend here.
    });
  },
  onError: function (err) {
    console.error(err);
    alert("There was an error with PayPal. Please try again.");
  }
 
}).render("#paypal-button-container");

// STRIPE (frontend)
const stripe = Stripe("YOUR_STRIPE_PUBLISHABLE_KEY");

stripeBtn.addEventListener("click", async () => {
  if (!validateCustomerInfo()) {
    alert("Please fill in all required customer info before checking out.");
    return;
  }
  if (orderItems.length === 0) {
    alert("Your order is empty.");
    return;
  }

  const totalText = cartTotalEl.textContent.replace("$", "");
  const total = parseFloat(totalText);

  try {
    const response = await fetch("http://localhost:3000/create-checkout-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Math.round(total * 100), // cents
        customer: {
          name: custName.value,
          email: custEmail.value,
          address: {
            line1: custStreet.value,
            city: custCity.value,
            state: custState.value,
            postal_code: custZip.value
          }
        },
        items: orderItems
      })
    });

    const session = await response.json();
    if (session.error) {
      alert("Stripe error: " + session.error);
      return;
    }

    const result = await stripe.redirectToCheckout({ sessionId: session.id });
    if (result.error) {
      alert(result.error.message);
    }
  } catch (err) {
    console.error(err);
    alert("There was an error starting Stripe checkout.");
  }
});