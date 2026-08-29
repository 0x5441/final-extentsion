function myCustomScript() {
  let menuIndex = 0;

  // أمان: إيقاف السكربت عند ظهور رسالة Rate Limit
  let stopScript = false;

  function checkRateLimit() {
    const messageExists = document.body.innerText.includes(
      "Sorry, you are rate limited"
    );

    if (messageExists) {
      stopScript = true;
      rateLimitObserver.disconnect();
      console.log("Script stopped: Rate limit detected.");
      return true;
    }

    return false;
  }

  const rateLimitObserver = new MutationObserver(() => {
    checkRateLimit();
  });

  rateLimitObserver.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

  checkRateLimit();

function clickNextMenu() {
  if (stopScript || checkRateLimit()) return;

  const menus = document.querySelectorAll(
    'button[data-testid="caret"]'
  );

  if (!menus[menuIndex]) {
    window.scrollBy({
      top: 500,
      behavior: "smooth"
    });
    return;
  }

  const menu = menus[menuIndex];
  menuIndex++;

  menu.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

  setTimeout(() => {
    if (stopScript || checkRateLimit()) return;

    menu.click();

    setTimeout(() => {
      if (stopScript || checkRateLimit()) return;

      const spans = [...document.querySelectorAll("span")];

      const follow = spans.find(element =>
        element.innerText.trim().startsWith("Follow @")
      );

      if (follow) {
        if (stopScript || checkRateLimit()) return;

        (
          follow.closest('[role="menuitem"]') ||
          follow.closest('[role="button"]') ||
          follow
        ).click();
      } else {
        const cancel = spans.find(element =>
          element.innerText.trim() === "Cancel"
        );

        if (cancel) {
          if (stopScript || checkRateLimit()) return;

          (
            cancel.closest('[role="button"]') ||
            cancel.closest('[role="menuitem"]') ||
            cancel
          ).click();
        }
      }

      // الانتقال للمنيو التالي
      if (!stopScript && !checkRateLimit()) {
        setTimeout(clickNextMenu, 1500);
      }
    }, 1500);
  }, 1000);
}

clickNextMenu();


}

myCustomScript();