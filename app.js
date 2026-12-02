"use strict";

const form = document.querySelector("#calculator");
const billInput = form.elements.bill;
const peopleInput = form.elements.people;
const tipInput = form.elements.tip;
const decrement = document.querySelector("#decrement");
const increment = document.querySelector("#increment");
const presets = [...document.querySelectorAll("[data-tip]")];
const copy = document.querySelector("#copy");
const copyStatus = document.querySelector("#copy-status");
const manualCopy = document.querySelector("#copy-manually");

const output = {
  total: document.querySelector("#total"),
  base: document.querySelector("#base"),
  tip: document.querySelector("#tip-total"),
  shareLabel: document.querySelector("#share-label"),
  share: document.querySelector("#share"),
  remainder: document.querySelector("#remainder"),
};

const wholeRubles = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});
const fractionalRubles = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
});

function formatMoney(kopecks) {
  const formatter = kopecks % 100 === 0 ? wholeRubles : fractionalRubles;
  return formatter.format(kopecks / 100);
}

function parseHundredths(value) {
  const match = /^(\d+)(?:[.,](\d{0,2}))?$/.exec(value.trim());
  if (!match) return NaN;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

function markValidity(input, valid) {
  input.setAttribute("aria-invalid", String(!valid));
  document.querySelector("#" + input.id + "-error").hidden = valid;
}

function calculate() {
  const bill = parseHundredths(billInput.value);
  const people = /^\d+$/.test(peopleInput.value.trim()) ? Number(peopleInput.value) : NaN;
  const tipRate = parseHundredths(tipInput.value);
  const validBill = bill >= 1 && bill <= 100_000_000;
  const validPeople = people >= 1 && people <= 100;
  const validTip = tipRate >= 0 && tipRate <= 10_000;

  markValidity(billInput, validBill);
  markValidity(peopleInput, validPeople);
  markValidity(tipInput, validTip);
  decrement.disabled = validPeople && people === 1;
  increment.disabled = validPeople && people === 100;
  for (const button of presets) {
    button.setAttribute("aria-pressed", String(tipRate === Number(button.dataset.tip) * 100));
  }
  if (!validBill || !validPeople || !validTip) return null;

  const tip = Math.floor((bill * tipRate + 5_000) / 10_000);
  const total = bill + tip;
  const share = Math.floor(total / people);
  const remainder = total % people;
  return { bill, people, tip, total, share, remainder };
}

let summary = "";

function render() {
  const result = calculate();
  copy.disabled = !result;
  copyStatus.hidden = true;
  manualCopy.hidden = true;
  output.shareLabel.textContent = result?.remainder ? "Как разделить точно" : "На человека";
  output.remainder.hidden = !result?.remainder;

  if (!result) {
    output.total.textContent = "—";
    output.base.textContent = "—";
    output.tip.textContent = "—";
    output.share.textContent = "—";
    summary = "";
    return;
  }

  const { bill, people, tip, total, share, remainder } = result;
  output.total.textContent = formatMoney(total);
  output.base.textContent = formatMoney(bill);
  output.tip.textContent = formatMoney(tip);
  output.share.textContent = remainder
    ? (people - remainder) + " чел. по " + formatMoney(share)
    : formatMoney(share);
  output.remainder.textContent = remainder ? remainder + " чел. по " + formatMoney(share + 1) : "";

  summary = [
    "Делим счёт на " + people + " чел.",
    "Счёт — " + formatMoney(bill),
    "Чаевые — " + formatMoney(tip),
    "Итого — " + formatMoney(total),
    remainder ? output.share.textContent + ", " + output.remainder.textContent : "На человека — " + formatMoney(share),
  ].join("\n");
}

function changePeople(delta) {
  const entered = Number(peopleInput.value);
  const current = Number.isInteger(entered) && entered >= 1 && entered <= 100 ? entered : 1;
  peopleInput.value = String(Math.max(1, Math.min(100, current + delta)));
  render();
}

decrement.addEventListener("click", () => changePeople(-1));
increment.addEventListener("click", () => changePeople(1));
form.addEventListener("input", render);
form.addEventListener("reset", (event) => {
  event.preventDefault();
  for (const input of [billInput, peopleInput, tipInput]) input.value = input.defaultValue;
  render();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  render();
});
for (const button of presets) {
  button.addEventListener("click", () => {
    tipInput.value = button.dataset.tip;
    render();
  });
}

copy.addEventListener("click", async () => {
  const text = summary;
  let copied = false;

  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // The browser may deny clipboard access.
    }
  }

  if (!copied && text === summary) {
    manualCopy.value = text;
    manualCopy.hidden = false;
    manualCopy.select();
    try {
      copied = document.execCommand("copy");
    } catch {
      // Leave the selected text available for manual copying.
    }
    if (copied) copy.focus();
    manualCopy.hidden = copied;
  }

  if (text === summary) {
    copyStatus.hidden = false;
    copyStatus.textContent = copied ? "Расчёт скопирован." : "Скопируйте выделенный текст.";
  }
});

render();
