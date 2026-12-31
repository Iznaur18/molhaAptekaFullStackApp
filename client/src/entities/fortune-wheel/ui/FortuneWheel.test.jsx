import { fireEvent, render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FortuneWheel } from "./FortuneWheel.jsx";

const sectors = [
  { chancePercent: 70, enabled: false },
  { chancePercent: 25, enabled: false },
  { chancePercent: 5, enabled: true, discountPercent: 10 },
];

it("не сбрасывает угол после остановки и игнорирует переходы подсветки", () => {
  const props = { sectors, rotation: 1863, onSpinEnd: vi.fn() };
  const { container, rerender } = render(<FortuneWheel {...props} spinning />);
  const rotor = container.querySelector(".fortune-wheel__rotor");
  fireEvent.transitionEnd(container.querySelector("path"), { propertyName: "fill" });
  expect(props.onSpinEnd).not.toHaveBeenCalled();
  const angle = rotor.style.transform;
  rerender(<FortuneWheel {...props} spinning={false} landedIndex={1} />);
  expect(rotor.style.transform).toBe(angle);
});

it("выделяет только выпавший сектор среди одинаковых и ставит его под стрелку", () => {
  const { container, rerender } = render(
    <FortuneWheel sectors={sectors} rotation={0} landedIndex={1} spinning />,
  );
  const landed = () => container.querySelectorAll(".fortune-wheel__sector_landed");
  expect(landed()).toHaveLength(0);
  rerender(<FortuneWheel sectors={sectors} rotation={0} landedIndex={1} />);
  expect(landed()).toHaveLength(1);
  expect(landed()[0]).toBe(container.querySelectorAll("path")[1]);
  expect(container.querySelector(".fortune-wheel__rotor").style.transform).toBe(
    "rotate(-297deg)",
  );
});

it("сохраняет выделение узкого призового сектора при повторном открытии", () => {
  const { container } = render(
    <FortuneWheel sectors={sectors} rotation={0} landedIndex={2} />,
  );
  expect(
    container.querySelector(".fortune-wheel__sector_landed + text"),
  ).toHaveTextContent("10%");
});
