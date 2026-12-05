

let items = [];

async function loadItems() {
    try {
        const response = await fetch("/api/items", {
            headers: {
                Authorization: "Bearer " +
                    sessionStorage.getItem("token")
            }
        });

        if (response.status === 401) {
            sessionStorage.removeItem("token");
            window.location.replace("/login.html");
            return;
        }
        if (!response.ok) {
            throw new Error("Unable to load items");
        }

        items = await response.json();
        displayItems(items);

    } catch (error) {
        document.getElementById("itemList")
            .textContent = "Unable to load items";
        console.error(error);
    }
}

function displayItems(data) {
    const container =
        document.getElementById("itemList");

    container.replaceChildren();

    data.forEach(item => {
        const card = document.createElement("div");
        card.className = "card";

        const name = document.createElement("h3");
        name.textContent = item.name;

        const category = document.createElement("p");
        category.textContent = "Category: " + item.category;

        const location = document.createElement("p");
        location.textContent = "Location: " + item.location;

        const description = document.createElement("p");
        description.textContent = item.description;

        const type = document.createElement("p");
        type.className = item.type.toLowerCase();
        type.textContent = "Type: " + item.type;

        card.append(name, location, type);

        const detailsBtn = document.createElement("button");
        detailsBtn.textContent = "View Details ↗";
        detailsBtn.className = "details-btn";

        const popup = document.createElement("dialog");
        popup.className = "item-popup ";
        if (item.image) {
            const img = document.createElement("img");
            img.src = item.image;
            img.alt = item.name;
            img.className = "compact-photo";
            popup.appendChild(img);
        }
        console.log("Item Data:", item);
        console.log("Image URL:", item.image);


        const modelGrid = document.createElement("div");
        modelGrid.className = "model-grid";

        const heading = name.cloneNode(true);
        heading.className = "model-title";

        const categoryBox = document.createElement("div");
        categoryBox.className = "model-box";
        categoryBox.textContent = " Category: " + item.category;

        const locationBox = document.createElement("div");
        locationBox.className = "model-box";
        locationBox.textContent = " Location: " + item.location;

        const descriptionBox = document.createElement("div");
        descriptionBox.className = "model-description";
        descriptionBox.textContent = " Description: " + item.description;

        modelGrid.append(categoryBox, locationBox, descriptionBox);

        const status = type.cloneNode(true);
        status.classList.add("model-status");

        popup.append(heading, modelGrid, status);

        const closeBtn = document.createElement("button");
        closeBtn.textContent = "Close";

        closeBtn.onclick = () => popup.close();
        popup.append(closeBtn);

        detailsBtn.onclick = () => popup.showModal();

        card.append(detailsBtn, popup);
        if (item.type === "Found") {
            const claimBtn = document.createElement("button");
            claimBtn.textContent = "Claim Item";
            claimBtn.className = "claim-btn";
            if (item.claimStatus) {
                claimBtn.textContent = "Claim Submitted - " + item.claimStatus;
                claimBtn.disabled = true;
                claimBtn.style.backgroundColor = "orange";
                claimBtn.style.color = "white";
            }
            claimBtn.addEventListener("click", async () => {
                const token = sessionStorage.getItem("token");

                if (!token) {
                    window.location.href = "/login.html";
                    return;
                }

                const reason = prompt(
                    "Describe why this item belongs to you:"
                );

                if (!reason || !reason.trim()) return;

                try {
                    const response = await fetch("/api/claims", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: "Bearer " + token
                        },
                        body: JSON.stringify({
                            itemId: item._id,
                            reason: reason.trim()
                        })
                    });

                    const data = await response.json();
                    alert(data.message);
                    if (response.ok) {
                        claimBtn.textContent = "Claim Submitted - Pending";
                        claimBtn.disabled = true;
                        claimBtn.style.backgroundColor = "orange";
                        claimBtn.style.color = "white";
                    }
                } catch (error) {
                    alert("Unable to submit claim");
                }
            });

            popup.insertBefore(claimBtn, closeBtn);
        }
        container.appendChild(card);
    });

    if (data.length === 0) {
        container.textContent = "No items found";
    }
}

function searchItems() {
    const keyword = document
        .getElementById("search")
        .value.toLowerCase();

    const results = items.filter(item =>
        item.name.toLowerCase().includes(keyword) ||
        item.location.toLowerCase().includes(keyword) ||
        item.category.toLowerCase().includes(keyword)
    );

    displayItems(results);
}

loadItems();
// Floating Particles Animation

function createParticles() {
    const hero = document.querySelector(".hero");

    if (!hero) return;

    for (let i = 0; i < 60; i++) {
        const particle = document.createElement("span");

        particle.className = "particle";

        const size = Math.random() * 4 + 2;

        particle.style.width = size + "px";
        particle.style.height = size + "px";

        particle.style.left = Math.random() * 100 + "%";
        particle.style.top = Math.random() * 100 + "%";

        particle.style.animationDuration =
            Math.random() * 8 + 4 + "s";

        particle.style.animationDelay =
            -Math.random() * 10 + "s";

        hero.appendChild(particle);
    }
}

createParticles();
// Mouse-following spotlight animation

document.addEventListener("pointermove", (e) => {
    const card = e.target.closest("#itemList .card");

    if (!card) return;

    const rect = card.getBoundingClientRect();

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    card.style.setProperty("--x", x + "px");
    card.style.setProperty("--y", y + "px");
});