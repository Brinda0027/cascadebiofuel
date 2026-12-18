/**
 * Cascade Biofuels - enquiry form
 * Sends the form to FormSubmit (https://formsubmit.co), which emails it to
 * the company inbox. No server or PHP needed, so it works on GitHub Pages.
 *
 * To change where enquiries go, change ENDPOINT below.
 * (After activating, FormSubmit emails you a random alias you can use
 *  here instead of the plain address, to hide it from spam bots.)
 */
(function () {
  "use strict";

  var ENDPOINT = "https://formsubmit.co/ajax/cascadebiofuels@gmail.com";
  var FALLBACK = 'Sorry, your message could not be sent. Please email us at ' +
    '<a href="mailto:cascadebiofuels@gmail.com">cascadebiofuels@gmail.com</a> or call ' +
    '<a href="tel:+919746074641">+91 97460 74641</a>.';

  var form = document.querySelector("#enquiry form");
  if (!form) return;

  var loading = form.querySelector(".loading");
  var errorBox = form.querySelector(".error-message");
  var sentBox = form.querySelector(".sent-message");
  var button = form.querySelector("button[type=submit]");

  function show(el, on) { if (el) el.classList.toggle("d-block", on); }

  // Runs after the field checks in professional.js (those stop the event if a field is wrong)
  form.addEventListener("submit", function (e) {
    e.preventDefault();

    show(errorBox, false);
    show(sentBox, false);
    show(loading, true);
    if (button) button.disabled = true;

    var fd = new FormData(form);
    var subject = (fd.get("subject") || "").toString().trim();
    var data = new FormData();
    data.append("_subject", "Website enquiry (" + (fd.get("service") || "General") + "): " + (subject || "New message"));
    data.append("_template", "table");
    data.append("_captcha", "false");
    data.append("_replyto", (fd.get("email") || "").toString());
    data.append("Enquiring about", fd.get("service") || "");
    data.append("Name", fd.get("name") || "");
    data.append("Email", fd.get("email") || "");
    data.append("Phone", fd.get("phone_full") || fd.get("phone") || "");
    data.append("Company", fd.get("company") || "");
    data.append("Location", fd.get("location") || "");
    data.append("Approx. quantity per month", fd.get("quantity") || "Not given");
    data.append("Subject", subject);
    data.append("Message", fd.get("message") || "");
    data.append("Consent to be contacted", fd.get("consent") ? "Yes" : "No");
    data.append("_honey", fd.get("website") || "");   // spam trap

    fetch(ENDPOINT, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          if (!res.ok || json.success === false || json.success === "false") {
            throw new Error(json.message || res.statusText);
          }
          return json;
        });
      })
      .then(function () {
        show(loading, false);
        show(sentBox, true);
        form.reset();
      })
      .catch(function (err) {
        if (window.console) console.warn("Enquiry form:", err);
        show(loading, false);
        if (errorBox) errorBox.innerHTML = FALLBACK;
        show(errorBox, true);
      })
      .then(function () { if (button) button.disabled = false; });
  });
})();
