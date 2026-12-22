// The only file to edit to start charging.
// checkout: a Stripe Payment Link. price: what the button says. unlock: SHA-256 hashes of valid codes ('rfc:' + code, lower case).
// While checkout is empty, everything is free and nothing on the page mentions a price.
// Stripe sends people back to illinois-rate-floor/?code=THECODE after they pay, which unlocks the page by itself.
window.RFC_CONFIG = { checkout: '', price: '$79', unlock: ['bf6f8db76a30d29cfa7d69644efc906bc2241953322a70dc9326072dd458ffa3'] };
