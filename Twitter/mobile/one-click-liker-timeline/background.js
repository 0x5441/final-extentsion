chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: myCustomScript
  });
});

function myCustomScript() {
  function getScrollTarget() {
    const candidates = [
      document.scrollingElement,
      document.documentElement,
      document.body,
      ...document.querySelectorAll("div, section, main")
    ];

    for (const el of candidates) {
      if (!el) continue;

      const style = getComputedStyle(el);

      const canScroll =
        (style.overflowY === "auto" ||
          style.overflowY === "scroll") &&
        el.scrollHeight > el.clientHeight;

      if (canScroll) return el;
    }

    return (
      document.scrollingElement ||
      document.documentElement ||
      document.body
    );
  }

  function moveButtonToUpperMiddle(button) {
    const scrollTarget = getScrollTarget();

    const buttonRect = button.getBoundingClientRect();

    // مكان الزر المطلوب: حوالي 30% من أعلى الشاشة
    const targetPosition = window.innerHeight * 0.30;

    const scrollAmount =
      buttonRect.top - targetPosition;

    if (
      scrollTarget === document.body ||
      scrollTarget === document.documentElement ||
      scrollTarget === document.scrollingElement
    ) {
      window.scrollBy({
        top: scrollAmount,
        behavior: "smooth"
      });
    } else {
      scrollTarget.scrollBy({
        top: scrollAmount,
        behavior: "smooth"
      });
    }
  }

  function likeAndScrollLoop() {
    let loopCount = 0;
    const maxLoops = 10;
    const pressed = new WeakSet();

    function doLikesThenScroll() {
      let likePressCount = 0;

      function pressLike() {
        // إعادة قراءة الأزرار بعد كل ضغطة
        const likes = Array.from(
          document.querySelectorAll(
            '[data-testid="like"]'
          )
        );

        const likeBtn = likes.find(
          (el) =>
            el.getAttribute("aria-pressed") !== "true" &&
            !pressed.has(el)
        );

        if (likePressCount >= 5 || !likeBtn) {
          doScroll();
          return;
        }

        // وضع الزر في الجزء العلوي قبل الضغط
        moveButtonToUpperMiddle(likeBtn);

        setTimeout(() => {
          likeBtn.click();

          pressed.add(likeBtn);
          likePressCount++;

          // تثبيت الزر في الجزء العلوي بعد الضغط
          moveButtonToUpperMiddle(likeBtn);

          const delay =
            1200 + Math.random() * 1000;

          setTimeout(pressLike, delay);
        }, 600);
      }

      function doScroll() {
        setTimeout(() => {
          const scrollTarget = getScrollTarget();

          if (
            scrollTarget === document.body ||
            scrollTarget === document.documentElement ||
            scrollTarget === document.scrollingElement
          ) {
            window.scrollBy({
              top: 750,
              behavior: "smooth"
            });
          } else {
            scrollTarget.scrollBy({
              top: 750,
              behavior: "smooth"
            });
          }

          loopCount++;

          if (loopCount < maxLoops) {
            setTimeout(
              doLikesThenScroll,
              2500
            );
          }
        }, 1500);
      }

      pressLike();
    }

    doLikesThenScroll();
  }

  likeAndScrollLoop();
}