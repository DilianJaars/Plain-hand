import { LIMITS, SHARED, submitReview } from "./reviews";
import { FRESH, afterOutcome, isDue, type Outcome, type PromptState } from "./prompt-schedule";
import { getItem, setItem } from "./storage";
import { snapshot } from "./timer";

const TICK = 5;

function load(): PromptState {
  try {
    const v = JSON.parse(getItem("prompt") ?? "") as Partial<PromptState>;
    return { seen: Number(v.seen) || 0, after: Number(v.after) || 0, never: v.never === true };
  } catch {
    return { ...FRESH };
  }
}

const save = (s: PromptState): void => setItem("prompt", JSON.stringify(s));

/** Never interrupt someone who is typing, locked out or already on the Reviews page. */
function goodMoment(): boolean {
  const el = document.activeElement;
  const typing = el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
  return !typing && !document.hidden && !snapshot().locked && window.location.hash !== "#reviews";
}

function show(): void {
  const box = document.createElement("form");
  box.className = "ask card";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-labelledby", "ask-title");
  box.noValidate = true;
  box.autocomplete = "off";
  box.innerHTML =
    '<button type="button" class="ask-x" data-close="later" aria-label="Close">×</button>' +
    '<h2 id="ask-title">How is Plainhand?</h2>' +
    '<fieldset class="rv-rate"><legend class="sr">Your rating</legend><div class="rate-row">' +
    [5, 4, 3, 2, 1]
      .map((n) => '<input type="radio" name="ask-rating" id="ask-' + n + '" value="' + n + '"><label for="ask-' + n + '"><span aria-hidden="true">★</span><span class="sr">' + n + " out of 5</span></label>")
      .join("") +
    "</div></fieldset>" +
    '<label class="ask-label" for="ask-text">Say something about the website <small>(optional)</small></label>' +
    '<textarea id="ask-text" class="rv-textarea" rows="3" maxlength="' + LIMITS.textMax + '"></textarea>' +
    '<div class="hp" aria-hidden="true"><input id="ask-site" type="text" tabindex="-1" aria-label="Leave this empty"></div>' +
    '<p class="muted small">' + (SHARED ? "Your rating and comment may be shown publicly as an anonymous review." : "Your rating is saved on this device only.") + "</p>" +
    '<div class="ask-btns"><button class="btn" type="submit">Send</button><button class="link-btn" type="button" data-close="later">Not now</button><button class="link-btn" type="button" data-close="never">Don\'t ask again</button></div>' +
    '<p class="rv-msg" role="status"></p>';

  const msg = box.querySelector<HTMLElement>(".rv-msg")!;
  const send = box.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const close = (outcome: Outcome): void => {
    save(afterOutcome(outcome, Date.now()));
    box.remove();
  };

  box.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-close]");
    if (b) close(b.dataset["close"] as Outcome);
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape") close("later");
  });
  box.addEventListener("submit", (e) => {
    e.preventDefault();
    const rating = Number(box.querySelector<HTMLInputElement>('input[name="ask-rating"]:checked')?.value ?? 0);
    send.disabled = true;
    msg.textContent = "Sending…";
    const text = box.querySelector<HTMLTextAreaElement>("#ask-text")!.value;
    const trap = box.querySelector<HTMLInputElement>("#ask-site")!.value;
    void submitReview("", rating, text, trap, true).then((r) => {
      if (!r.ok) {
        send.disabled = false;
        msg.textContent = r.message;
        return;
      }
      save(afterOutcome("sent", Date.now()));
      box.innerHTML = '<p class="hand ask-thanks" role="status">Thank you!</p>';
      window.setTimeout(() => box.remove(), 2500);
    });
  });

  document.body.appendChild(box);
}

export function startRatingPrompt(): void {
  window.setInterval(() => {
    if (document.hidden || document.querySelector(".ask")) return;
    const s = load();
    if (s.never) return;
    s.seen += TICK;
    save(s);
    if (isDue(s, Date.now()) && goodMoment()) show();
  }, TICK * 1000);
}
