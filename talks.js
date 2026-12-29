// Fireside talks: show each video's real YouTube thumbnail, and play it right on
// the page when clicked (privacy-enhanced youtube-nocookie player). Without
// JavaScript the cards still link to YouTube.
(function () {
  var cards = document.querySelectorAll("[data-youtube]");
  Array.prototype.forEach.call(cards, function (card) {
    var id = card.getAttribute("data-youtube");
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return;
    var screen = card.querySelector(".ghb-talk-screen");
    if (!screen) return;
    screen.style.backgroundImage = "url(https://i.ytimg.com/vi/" + id + "/hqdefault.jpg)";
    screen.style.backgroundSize = "cover";
    screen.style.backgroundPosition = "center";
    var art = screen.querySelector("svg");
    if (art) art.style.display = "none";
    var title = (card.querySelector("h3") || {}).textContent || "video";
    screen.setAttribute("aria-label", "Play: " + title.trim());
    screen.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open YouTube in a new tab
      e.preventDefault();
      var f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
      f.title = title.trim();
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      f.style.cssText = "width:100%;aspect-ratio:16/9;border:0;display:block;border-bottom:2px solid #22201B";
      screen.replaceWith(f);
    });
  });
})();
