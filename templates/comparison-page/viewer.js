// Remembers the Annotated switch from page to page, so it stays as the developer
// left it while they go through the screenshots. viewer.css does the switching.
const annotatedSwitch = document.getElementById("annotated-switch");
if (annotatedSwitch) {
    annotatedSwitch.checked = localStorage.getItem("annotated") === "on";
    annotatedSwitch.addEventListener("change", () => {
        localStorage.setItem("annotated", annotatedSwitch.checked ? "on" : "off");
    });
}
