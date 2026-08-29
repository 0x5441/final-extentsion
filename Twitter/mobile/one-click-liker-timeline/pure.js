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
      ...document.querySelectorAll('div, section, main')
    ];

    for (const el of candidates) {
      if (!el) continue;
      const style = getComputedStyle(el);
      const canScroll =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        el.scrollHeight > el.clientHeight;

      if (canScroll) return el;
    }

    return document.scrollingElement || document.documentElement || document.body;
  }

  function likeAndScrollLoop() {
    let loopCount = 0;
    const maxLoops = 10;
    const pressed = new WeakSet();

    function doLikesThenScroll() {
      const likes = Array.from(document.querySelectorAll('[data-testid="like"]'));
      let likePressCount = 0;

      function pressLike() {
        if (likePressCount < 5) {
          const likeBtn = likes.find(
            (el) => el.getAttribute('aria-pressed') !== 'true' && !pressed.has(el)
          );

          if (likeBtn) {
            likeBtn.click();
            pressed.add(likeBtn);
            likePressCount++;

            const delay = 1000 + Math.random() * 1000;
            setTimeout(pressLike, delay);
          } else {
            doScroll();
          }
        } else {
          doScroll();
        }
      }

      function doScroll() {
        const scrollDistance = Math.floor(window.innerHeight * 2.5);

        setTimeout(() => {
          const main = document.querySelector('main');
          const scrollTarget = getScrollTarget();

          if (main && main.scrollHeight > main.clientHeight) {
            main.scrollTop += scrollDistance;
          } else if (scrollTarget && scrollTarget.scrollHeight > scrollTarget.clientHeight) {
            scrollTarget.scrollTop += scrollDistance;
          } else if (document.scrollingElement) {
            document.scrollingElement.scrollTop += scrollDistance;
          } else {
            window.scrollTo(0, window.scrollY + scrollDistance);
          }

          loopCount++;
          if (loopCount < maxLoops) {
            setTimeout(doLikesThenScroll, 2500);
          }
        }, 1500);
      }

      pressLike();
    }

    doLikesThenScroll();
  }

  likeAndScrollLoop();
}

myCustomScript();