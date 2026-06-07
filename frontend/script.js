const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

menuToggle.addEventListener("click", () => {
  navLinks.classList.toggle("active");
});

// Close menu after clicking a link
document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("active");
  });
});

// Load Projects from API

async function loadProjects() {
  try {
    const response = await fetch("http://localhost:5000/api/projects");
    const result = await response.json();

    const projectGrid = document.getElementById("projectGrid");

    projectGrid.innerHTML = result.data.map(project => `
      <div class="project-card">
        <img src="http://localhost:5000${project.image}" alt="${project.title}">
        <div class="project-content">
          <h3>${project.title}</h3>
          <p>${project.description}</p>
        </div>
      </div>
    `).join("");

  } catch (error) {
    console.error("Error loading projects:", error);
  }
}

loadProjects();