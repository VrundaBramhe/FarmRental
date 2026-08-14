document.addEventListener("DOMContentLoaded", async () => {
  const container = document.querySelector(".manage-list");
  if (!container) return;

  const userJSON = localStorage.getItem("farmUser");
  if (!userJSON) {
    window.location.href = "index.html";
    return;
  }

  const token = localStorage.getItem("farmToken");

  async function fetchInventory() {
    try {
      // Now uses auth-protected endpoint — derives user from token
      const response = await fetch("/api/equipment/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();

      if (response.status === 401 || response.status === 403) {
        alert("Session expired. Please log in again.");
        localStorage.removeItem("farmUser");
        localStorage.removeItem("farmToken");
        window.location.href = "index.html";
        return;
      }

      if (result.success) renderInventory(result.data);
    } catch (error) {
      container.innerHTML = "Error loading inventory.";
    }
  }

  function renderInventory(items) {
    if (items.length === 0) {
      container.innerHTML =
        '<p style="text-align:center;">No equipment listed.</p>';
      return;
    }

    container.innerHTML = "";
    items.forEach((item) => {
      // Image logic — supports Cloudinary URLs and fallbacks
      let imagePath = "https://placehold.co/300x200?text=No+Image";

      if (item.imageUrl) {
        if (item.imageUrl.startsWith("http")) {
          imagePath = item.imageUrl;
        }
      }

      const cardHTML = `
              <div class="manage-item">
                <div class="manage-item-top">
                  <img src="${imagePath}" alt="${item.category}" class="manage-thumb" style="width:80px; height:80px; object-fit:cover;">
                  <div class="manage-item-info">
                    <p class="manage-item-name">${item.category}</p>
                    <p class="manage-item-price">₹${item.dailyPrice} / day</p>
                    <p class="manage-item-district">${item.districtLocation}</p>
                  </div>
                </div>
                <div class="manage-item-actions">
                  <button class="action-btn delete" onclick="deleteItem('${item._id}')">Delete</button>
                  <button class="action-btn edit" onclick="alert('Feature coming soon!')">Edit</button>
                </div>
              </div>
            `;
      container.insertAdjacentHTML("beforeend", cardHTML);
    });
  }

  window.deleteItem = async (equipmentId) => {
    if (!confirm("Are you sure?")) return;
    const response = await fetch(`/api/equipment/${equipmentId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const result = await response.json();
    if (result.success) fetchInventory();
    else alert(result.message);
  };

  fetchInventory();
});
