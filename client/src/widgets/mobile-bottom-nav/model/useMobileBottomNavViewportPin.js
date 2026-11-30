import { useEffect } from "react";

/**
 * Раньше поджимали бар к visualViewport (адресная строка / клавиатура) через
 * `translateY` — при скролле к краям бар прыгал. Оставляем CSS
 * `position: fixed; bottom: …` без JS-сдвига.
 *
 * @param {import("react").RefObject<HTMLElement | null>} navRef
 */
export function useMobileBottomNavViewportPin(navRef) {
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return undefined;
    }
    nav.style.removeProperty("transform");
    return undefined;
  }, [navRef]);
}
