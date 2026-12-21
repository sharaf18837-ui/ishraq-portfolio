// About & Education page. Empty blocks are hidden automatically.
(async function () {
  const { $ } = window.UI;
  const { esc, photoUrl } = window.DB;
  const s = await Site.boot("about");
  if (!s) return;
  const sec = s.sections || {};

  $("#aPhoto").src = photoUrl(s.profile_image_url);
  $("#aPhoto").alt = "Portrait of " + (s.name || "");

  const text = (id, box, value, visible = true) => {
    $(id).textContent = value || "";
    $(box).hidden = !value || !visible;
  };
  const about = sec.about !== false;
  text("#aIntro", "#bIntro", s.intro, about);
  text("#aAbout", "#bAbout", s.about, about);
  text("#aEdu", "#bEdu", s.education, sec.education !== false);
  text("#aGoals", "#bGoals", s.goals, about);
  text("#aAsp", "#bAsp", s.aspirations, about);

  const chips = (v) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean).map((x) => `<span class="chip">${esc(x)}</span>`).join("");
  $("#aSkills").innerHTML = chips(s.skills);
  $("#aInterests").innerHTML = chips(s.interests);
  $("#bSkills").hidden = !about || !(s.skills || s.interests);

  if ([...document.querySelectorAll(".stack .card")].every((c) => c.hidden)) {
    $(".stack").innerHTML = '<p class="empty">Information will appear here soon.</p>';
  }
  Site.ready();
})();
