import { useEffect, useMemo, useState } from "react";

import { EDIT_PROFILE_MODAL_UI } from "../../../shared/config/appUiCopy.js";

const MONTH_LABELS_RU = [
  "Январь",
  "Февраль",
  "Март",
  "Апрель",
  "Май",
  "Июнь",
  "Июль",
  "Август",
  "Сентябрь",
  "Октябрь",
  "Ноябрь",
  "Декабрь",
];

const CURRENT_YEAR = new Date().getFullYear();
const MIN_YEAR = 1900;

/**
 * @param {string} raw
 * @returns {{ year: number, month: number, day: number }}
 */
function parseIsoDay(raw) {
  const value = String(raw ?? "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { year: 0, month: 0, day: 0 };
  return {
    year: Number(match[1]) || 0,
    month: Number(match[2]) || 0,
    day: Number(match[3]) || 0,
  };
}

/**
 * @param {number} year
 * @param {number} month
 */
function daysInMonth(year, month) {
  if (!year || !month) return 31;
  return new Date(year, month, 0).getDate();
}

/**
 * @param {number} year
 * @param {number} month
 * @param {number} day
 */
function toIsoDay(year, month, day) {
  if (!year || !month || !day) return "";
  const maxDay = daysInMonth(year, month);
  const safeDay = Math.min(day, maxDay);
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;
}

/**
 * Выбор даты рождения: день · месяц · год (вместо type="date").
 * Значение формы — YYYY-MM-DD или "".
 *
 * @param {{
 *   value: string,
 *   disabled?: boolean,
 *   onChange: (next: string) => void,
 * }} props
 */
export function BirthDateSelects({ value, disabled = false, onChange }) {
  const parsed = parseIsoDay(value);
  const [year, setYear] = useState(parsed.year);
  const [month, setMonth] = useState(parsed.month);
  const [day, setDay] = useState(parsed.day);

  useEffect(() => {
    const next = parseIsoDay(value);
    setYear(next.year);
    setMonth(next.month);
    setDay(next.day);
  }, [value]);

  const yearOptions = useMemo(() => {
    /** @type {number[]} */
    const years = [];
    for (let y = CURRENT_YEAR; y >= MIN_YEAR; y -= 1) years.push(y);
    return years;
  }, []);

  const dayCount = daysInMonth(year || CURRENT_YEAR - 18, month || 1);

  const commit = (nextYear, nextMonth, nextDay) => {
    setYear(nextYear);
    setMonth(nextMonth);
    setDay(nextDay);
    onChange(toIsoDay(nextYear, nextMonth, nextDay));
  };

  return (
    <div
      className="edit-profile-birth-date"
      role="group"
      aria-label={EDIT_PROFILE_MODAL_UI.LABEL_BIRTH}
    >
      <select
        className="edit-profile-modal__input edit-profile-birth-date__select"
        name="userBirthDateDay"
        value={day || ""}
        disabled={disabled}
        aria-label={EDIT_PROFILE_MODAL_UI.BIRTH_DAY}
        onChange={(event) => {
          const nextDay = Number(event.target.value) || 0;
          commit(year, month, nextDay);
        }}
      >
        <option value="">{EDIT_PROFILE_MODAL_UI.BIRTH_DAY}</option>
        {Array.from({ length: dayCount }, (_, index) => {
          const n = index + 1;
          return (
            <option key={n} value={n}>
              {String(n).padStart(2, "0")}
            </option>
          );
        })}
      </select>

      <select
        className="edit-profile-modal__input edit-profile-birth-date__select edit-profile-birth-date__select_month"
        name="userBirthDateMonth"
        value={month || ""}
        disabled={disabled}
        aria-label={EDIT_PROFILE_MODAL_UI.BIRTH_MONTH}
        onChange={(event) => {
          const nextMonth = Number(event.target.value) || 0;
          const maxDay = daysInMonth(year || CURRENT_YEAR - 18, nextMonth || 1);
          const nextDay = day ? Math.min(day, maxDay) : 0;
          commit(year, nextMonth, nextDay);
        }}
      >
        <option value="">{EDIT_PROFILE_MODAL_UI.BIRTH_MONTH}</option>
        {MONTH_LABELS_RU.map((label, index) => (
          <option key={label} value={index + 1}>
            {label}
          </option>
        ))}
      </select>

      <select
        className="edit-profile-modal__input edit-profile-birth-date__select"
        name="userBirthDateYear"
        value={year || ""}
        disabled={disabled}
        aria-label={EDIT_PROFILE_MODAL_UI.BIRTH_YEAR}
        onChange={(event) => {
          const nextYear = Number(event.target.value) || 0;
          const maxDay = daysInMonth(nextYear || CURRENT_YEAR - 18, month || 1);
          const nextDay = day ? Math.min(day, maxDay) : 0;
          commit(nextYear, month, nextDay);
        }}
      >
        <option value="">{EDIT_PROFILE_MODAL_UI.BIRTH_YEAR}</option>
        {yearOptions.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </select>

      {value || year || month || day ? (
        <button
          type="button"
          className="edit-profile-birth-date__clear"
          disabled={disabled}
          onClick={() => commit(0, 0, 0)}
        >
          {EDIT_PROFILE_MODAL_UI.CLEAR_FIELD}
        </button>
      ) : null}
    </div>
  );
}
