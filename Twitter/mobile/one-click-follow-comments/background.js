chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: myCustomScript
  });
});

function myCustomScript() {
  const processedMenus = new WeakSet();
  const processedPosts = new Set();

  let stopScript = false;
  let scrollAttempts = 0;

  const maxScrollAttempts = 20;

  // إيقاف السكربت عند ظهور Rate Limit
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

  // إنشاء معرّف للمنشور لمنع تكراره
  function getPostKey(menu) {
    const post = menu.closest("article");
    const statusLink = post?.querySelector('a[href*="/status/"]');

    return statusLink?.href || null;
  }

  // التحقق هل تمت معالجة العنصر سابقًا
  function isProcessed(menu) {
    const postKey = getPostKey(menu);

    return (
      processedMenus.has(menu) ||
      (postKey && processedPosts.has(postKey))
    );
  }

  // تسجيل العنصر بأنه تمت معالجته
  function markProcessed(menu) {
    processedMenus.add(menu);

    const postKey = getPostKey(menu);

    if (postKey) {
      processedPosts.add(postKey);
    }
  }

  // جلب العنصر التالي
  function getNextMenu() {
    const menus = [
      ...document.querySelectorAll(
        'button[data-testid="caret"]'
      )
    ].filter((menu) => !isProcessed(menu));

    if (!menus.length) {
      return null;
    }

    // البدء بأول عنصر ظاهر حاليًا في الشاشة
    const visibleMenu = menus.find((menu) => {
      const rect = menu.getBoundingClientRect();

      return (
        rect.bottom > 0 &&
        rect.top < window.innerHeight
      );
    });

    if (visibleMenu) {
      return visibleMenu;
    }

    // بعد إنهاء العناصر الظاهرة:
    // اختيار أقرب عنصر موجود أسفل الشاشة
    const menusBelowScreen = menus
      .filter((menu) => {
        return (
          menu.getBoundingClientRect().top >=
          window.innerHeight
        );
      })
      .sort((firstMenu, secondMenu) => {
        return (
          firstMenu.getBoundingClientRect().top -
          secondMenu.getBoundingClientRect().top
        );
      });

    return menusBelowScreen[0] || null;
  }

  // السكرول ثم إعادة البحث عن العناصر الجديدة
  function scrollAndRetry() {
    if (stopScript || checkRateLimit()) {
      return;
    }

    if (scrollAttempts >= maxScrollAttempts) {
      console.log(
        "Script stopped: no new menus were found."
      );

      rateLimitObserver.disconnect();

      return;
    }

    scrollAttempts++;

    window.scrollBy({
      top: 500,
      behavior: "smooth"
    });

    // إعادة البحث بعد انتظار تحميل العناصر الجديدة
    setTimeout(clickNextMenu, 1800);
  }

  function clickNextMenu() {
    if (stopScript || checkRateLimit()) {
      return;
    }

    // إعادة جمع العناصر في كل دورة
    const menu = getNextMenu();

    if (!menu) {
      scrollAndRetry();
      return;
    }

    scrollAttempts = 0;
    markProcessed(menu);

    const rect = menu.getBoundingClientRect();

    const isVisible =
      rect.bottom > 0 &&
      rect.top < window.innerHeight;

    // لا يحرك الصفحة إذا كان العنصر ظاهرًا أصلًا
    if (!isVisible) {
      menu.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }

    setTimeout(
      () => {
        if (stopScript || checkRateLimit()) {
          return;
        }

        menu.click();

        setTimeout(() => {
          if (stopScript || checkRateLimit()) {
            return;
          }

          const spans = [
            ...document.querySelectorAll("span")
          ];

          const follow = spans.find((element) =>
            element.innerText
              .trim()
              .startsWith("Follow @")
          );

          if (follow) {
            (
              follow.closest('[role="menuitem"]') ||
              follow.closest('[role="button"]') ||
              follow
            ).click();
          } else {
            const cancel = spans.find((element) =>
              element.innerText.trim() === "Cancel"
            );

            if (cancel) {
              (
                cancel.closest('[role="button"]') ||
                cancel.closest('[role="menuitem"]') ||
                cancel
              ).click();
            }
          }

          // الانتقال للعنصر التالي
          if (!stopScript && !checkRateLimit()) {
            setTimeout(clickNextMenu, 1500);
          }
        }, 1500);
      },
      isVisible ? 200 : 1000
    );
  }

  checkRateLimit();
  clickNextMenu();
}