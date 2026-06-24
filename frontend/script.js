const API_URL = "http://localhost:5000/api";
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

async function loadServices() {
  try {
    const response = await fetch(`${API_URL}/services`);
    const result = await response.json();

    const serviceGrid = document.getElementById("serviceGrid");

    serviceGrid.innerHTML = "";

    result.data.forEach(service => {
      serviceGrid.innerHTML += `
        <div class="service-card">
          <img
            src="http://localhost:5000${service.image}"
            alt="${service.title}"
            class="service-image"
          >

          <h3>${service.title}</h3>

          <p>${service.description}</p>
        </div>
      `;
    });

  } catch (error) {
    console.error("Error loading services:", error);
  }
}


async function loadProjects() {
  try {
    const response = await fetch(`${API_URL}/projects`);
    const result = await response.json();

    const projectGrid = document.getElementById("projectGrid");

    projectGrid.innerHTML = "";

    result.data.forEach(project => {
      projectGrid.innerHTML += `
        <div class="project-card">

          <img
            src="http://localhost:5000${project.image}"
            alt="${project.title}"
            class="project-image"
          >

          <div class="project-content">
            <h3>${project.title}</h3>

            <p>${project.description}</p>

            <p><strong>Location:</strong> ${project.location}</p>

            <p><strong>Category:</strong> ${project.category}</p>
          </div>

        </div>
      `;
    });

  } catch (error) {
    console.error("Error loading projects:", error);
  }
}


async function loadTestimonials() {
  try {
    const response = await fetch(`${API_URL}/testimonials`);
    const result = await response.json();

    const testimonialGrid =
      document.getElementById("testimonialGrid");

    testimonialGrid.innerHTML = "";

    result.data.forEach(testimonial => {
      testimonialGrid.innerHTML += `
        <div class="testimonial-card">

          <img
            src="http://localhost:5000${testimonial.image}"
            alt="${testimonial.name}"
            class="testimonial-image"
          >

          <p>"${testimonial.message}"</p>

          <h4>${testimonial.name}</h4>

          <small>${testimonial.position}</small>

        </div>
      `;
    });

  } catch (error) {
    console.error("Error loading testimonials:", error);
  }
}
async function sendContactMessage(event) {
  event.preventDefault();

  const contactData = {
    name: document.getElementById("name").value,
    email: document.getElementById("email").value,
    phone: document.getElementById("phone").value,
    subject: document.getElementById("subject").value,
    message: document.getElementById("message").value,
  };

  try {
    const response = await fetch(
      `${API_URL}/contacts`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(contactData),
      }
    );

    const result = await response.json();

    if (result.success) {
      alert("Message sent successfully!");

      document
        .getElementById("contactForm")
        .reset();
    } else {
      alert("Failed to send message.");
    }

  } catch (error) {
    console.error(error);
    alert("Server error.");
  }
}
loadServices();
loadProjects();
loadTestimonials();

document
  .getElementById("contactForm")
  .addEventListener(
    "submit",
    sendContactMessage
  );