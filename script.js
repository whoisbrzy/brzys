window.addEventListener("DOMContentLoaded", () => {
  const counter = document.getElementById("view-count");

  if (!counter) return;

  fetch("/api/views", { method: "GET", cache: "no-store" })
    .then((response) => {
      if (!response.ok) throw new Error("Counter unavailable");
      return response.json();
    })
    .then((data) => {
      counter.textContent = Number(data.views).toLocaleString();
    })
    .catch(() => {
      counter.textContent = "Unavailable";
    });
});
