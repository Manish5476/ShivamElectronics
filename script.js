const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-nav");

menuButton?.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  navigation.classList.toggle("open", !isOpen);
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navigation.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

const slides = [
  {
    src: "./assets/images/showroom-hero.svg",
    alt: "Modern appliances and furniture in a Shivam Electronics showroom",
    badge: "TRUSTED SHOWROOM"
  },
  {
    src: "./assets/images/festive-offers.svg",
    alt: "Shivam Electronics festive appliances and furniture offers",
    badge: "FESTIVE MEGA OFFER"
  },
  {
    src: "./assets/images/shaadi-combo.svg",
    alt: "Shaadi and home appliance and furniture combos",
    badge: "SHAADI & HOME COMBO"
  },
  {
    src: "./assets/images/easy-emi-delivery.svg",
    alt: "Easy EMI and free Surat home delivery",
    badge: "EASY EMI & FREE DELIVERY"
  }
];

const slideFrame = document.querySelector(".showcase-frame");
const slideImage = document.querySelector("#hero-slide-image");
const slideBadge = document.querySelector("#hero-slide-badge");
const slideTabs = document.querySelectorAll(".hero-tabs [role='tab']");
let activeSlide = 0;
let slideTimer;

function setSlide(index) {
  activeSlide = (index + slides.length) % slides.length;
  slideTabs.forEach((tab, tabIndex) => tab.setAttribute("aria-selected", String(tabIndex === activeSlide)));
  slideFrame?.classList.add("is-changing");
  window.setTimeout(() => {
    if (slideImage) {
      slideImage.src = slides[activeSlide].src;
      slideImage.alt = slides[activeSlide].alt;
    }
    if (slideBadge) slideBadge.textContent = slides[activeSlide].badge;
    slideFrame?.classList.remove("is-changing");
  }, 180);
}

slideTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    setSlide(index);
    window.clearInterval(slideTimer);
  });
});

slideTimer = window.setInterval(() => setSlide(activeSlide + 1), 6000);

const sections = [...document.querySelectorAll("main section[id], footer[id]")];
const navLinks = [...document.querySelectorAll(".primary-nav a")];
const navObserver = new IntersectionObserver((entries) => {
  const visible = entries.find((entry) => entry.isIntersecting);
  if (!visible) return;
  navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${visible.target.id}`));
}, { rootMargin: "-30% 0px -60%", threshold: 0 });
sections.forEach((section) => navObserver.observe(section));

document.querySelector("#year").textContent = new Date().getFullYear();

const galleryMain = document.querySelector("#gallery-main-image");
const galleryThumbs = document.querySelectorAll(".gallery-thumb");

galleryThumbs.forEach((thumb) => {
  thumb.addEventListener("click", () => {
    galleryThumbs.forEach((item) => {
      item.classList.remove("active");
      item.removeAttribute("aria-current");
    });
    thumb.classList.add("active");
    thumb.setAttribute("aria-current", "true");
    if (galleryMain) galleryMain.src = thumb.dataset.image;
  });
});
