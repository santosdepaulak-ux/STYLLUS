(() => {
  const autoplayVideos = document.querySelectorAll("video.autoplay");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const video = entry.target;
        if (entry.isIntersecting) {
          if (video.preload === "none") video.preload = "auto";
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    }, { threshold: 0.2 });
    autoplayVideos.forEach((video) => observer.observe(video));
  }

  const lightbox = document.querySelector(".lightbox");
  const image = lightbox.querySelector("img");
  const caption = lightbox.querySelector(".lightbox-caption");
  let current = [];
  let index = 0;

  function show(i) {
    index = (i + current.length) % current.length;
    image.src = current[index].src;
    image.alt = current[index].alt;
    caption.textContent = current[index].alt;
  }

  function close() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-gallery]").forEach((gallery) => {
    const images = Array.from(gallery.querySelectorAll("img"));
    images.forEach((img, i) => {
      img.addEventListener("click", () => {
        current = images;
        show(i);
        lightbox.hidden = false;
        document.body.style.overflow = "hidden";
      });
    });
  });

  lightbox.querySelector(".lightbox-close").addEventListener("click", close);
  lightbox.querySelector(".lightbox-prev").addEventListener("click", () => show(index - 1));
  lightbox.querySelector(".lightbox-next").addEventListener("click", () => show(index + 1));
  lightbox.addEventListener("click", (event) => { if (event.target === lightbox) close(); });
  document.addEventListener("keydown", (event) => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") close();
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });

  const narrated = document.querySelector("#video-narrado");
  document.querySelectorAll("[data-seek]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!narrated) return;
      const start = () => {
        narrated.currentTime = Number(button.dataset.seek);
        narrated.play().catch(() => {});
      };
      if (narrated.readyState >= 1) start();
      else narrated.addEventListener("loadedmetadata", start, { once: true });
      narrated.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  });

  let touchX = null;
  lightbox.addEventListener("touchstart", (event) => { touchX = event.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener("touchend", (event) => {
    if (touchX === null) return;
    const dx = event.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });
})();
