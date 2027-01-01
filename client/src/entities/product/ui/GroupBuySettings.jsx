import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getTopModalFocusLayer } from "../../../shared/lib/modalFocusStack.js";
import {
  INTEGER_INPUT_FIELD_PROPS,
  keepDigitsOnly,
} from "../../../shared/lib/numericInput.js";
import { useDialogFocusTrap } from "../../../shared/lib/useDialogFocusTrap.js";
import { useScrollLock } from "../../../shared/lib/useScrollLock.js";
import { useWholesalePriceSheetAnimation } from "./useWholesalePriceSheetAnimation.js";

import "./WholesalePriceModal.css";

const TITLE_ID = "group-buy-settings";
export function GroupBuySettings({
  isOpen,
  onClose,
  g,
  days,
  setDays,
  tiers,
  setTiers,
  repeat,
  setRepeat,
  busy,
  message,
  submit,
  button,
}) {
  return (
    <GroupBuySheet
      isOpen={isOpen}
      onClose={onClose}
      footer={
        <button
          type="button"
          disabled={busy}
          className="wholesale-price-modal__save"
          onClick={submit}
        >
          {button}
        </button>
      }
    >
      {g ? (
        <>
          <p className="wholesale-price-modal__hint">
            {g.phase === "collect" ? "Сбор до " : "Предзаказы до "}
            {new Date(g.deadline).toLocaleString("ru-RU")} · {g.count} участн. ·{" "}
            {g.units} шт.
          </p>
          {g.tiers.map((t) => (
            <strong key={t.qty}>
              От {t.qty} шт. — {t.price} ₽ за штуку
            </strong>
          ))}
          <p className="wholesale-price-modal__hint">
            Заказано {g.confirmed} шт. · Повтор {g.repeat ? "включён" : "выключен"}
          </p>
        </>
      ) : (
        <>
          {tiers.map((t, i) => (
            <div key={i} className="wholesale-price-modal__field-row">
              {["qty", "price"].map((k) => (
                <label
                  key={k}
                  className="wholesale-price-modal__field wholesale-price-modal__field--half"
                >
                  <span className="wholesale-price-modal__label">
                    {k === "qty" ? "От скольких шт." : "Цена за штуку, ₽"}
                  </span>
                  <input
                    className="wholesale-price-modal__input"
                    type="number"
                    inputMode="numeric"
                    {...INTEGER_INPUT_FIELD_PROPS}
                    aria-label={k === "qty" ? "Шт." : "Цена ₽"}
                    disabled={busy}
                    value={t[k]}
                    onChange={(e) => {
                      const value = keepDigitsOnly(e.target.value);
                      setTiers(
                        tiers.map((x, j) => (i === j ? { ...x, [k]: value } : x)),
                      );
                    }}
                  />
                </label>
              ))}
              {tiers.length > 1 && (
                <button
                  type="button"
                  className="gb-remove-tier"
                  aria-label={"Удалить уровень " + (i + 1)}
                  disabled={busy}
                  onClick={() => setTiers(tiers.filter((_, j) => j !== i))}
                >
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <path d="M5 5l14 14M19 5L5 19" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          {tiers.length < 5 && (
            <button
              type="button"
              className="app-btn app-btn--secondary"
              disabled={busy}
              onClick={() => setTiers([...tiers, { qty: "", price: "" }])}
            >
              + Добавить уровень
            </button>
          )}
          <label className="wholesale-price-modal__field">
            <span className="wholesale-price-modal__label">
              Срок сбора, от 1 до 30 дней
            </span>
            <input
              aria-label="Дни"
              className="wholesale-price-modal__input"
              type="number"
              min={1}
              max={30}
              inputMode="numeric"
              {...INTEGER_INPUT_FIELD_PROPS}
              value={days}
              disabled={busy}
              onChange={(e) => setDays(keepDigitsOnly(e.target.value))}
            />
          </label>
          <label className="wholesale-price-modal__promo-enabled">
            <input
              type="checkbox"
              checked={repeat}
              disabled={busy}
              onChange={(e) => setRepeat(e.target.checked)}
            />
            Повторять сбор автоматически
          </label>
          <p className="wholesale-price-modal__hint">
            Один покупатель занимает одно место в группе. После сбора у участников будет
            до 12 часов на предзаказ. Если все подтвердят раньше, цена зафиксируется
            сразу. Итоговая цена зависит от количества заказанных товаров. Товар не
            резервируется.
          </p>
        </>
      )}
      {message && (
        <p role="alert" className="wholesale-price-modal__error">
          {message}
        </p>
      )}
    </GroupBuySheet>
  );
}
export function GroupBuySheet({ isOpen, onClose, children, footer }) {
  const panelRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const closeButtonRef = useRef(/** @type {HTMLButtonElement | null} */ (null));
  const { mounted, isVisible } = useWholesalePriceSheetAnimation(isOpen);

  useScrollLock(mounted);
  useDialogFocusTrap(panelRef, {
    active: isOpen && isVisible,
    initialFocusRef: closeButtonRef,
  });

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key !== "Escape") {
        return;
      }
      const topLayer = getTopModalFocusLayer();
      if (!topLayer || topLayer.container !== panelRef.current) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen, onClose]);

  if (!mounted) {
    return null;
  }

  const backdropClassName = [
    "wholesale-price-modal__backdrop",
    isVisible ? "wholesale-price-modal__backdrop--open" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return createPortal(
    <div className={backdropClassName} role="presentation">
      <div className="wholesale-price-modal__scrim" aria-hidden="true" />
      <button
        type="button"
        className="wholesale-price-modal__dismiss"
        aria-label={"Закрыть"}
        onClick={onClose}
      />
      <div className="wholesale-price-modal__keyboard-bleed" aria-hidden="true" />
      <div
        ref={panelRef}
        className="wholesale-price-modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
      >
        <header className="wholesale-price-modal__header">
          <h2 id={TITLE_ID} className="wholesale-price-modal__title">
            {"Групповая покупка"}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="wholesale-price-modal__close"
            onClick={onClose}
          >
            {"Закрыть"}
          </button>
        </header>
        <div className="wholesale-price-modal__body">{children}</div>
        <footer className="wholesale-price-modal__footer">{footer}</footer>
      </div>
    </div>,
    document.body,
  );
}
