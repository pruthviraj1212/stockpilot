const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const average = (xs) => sum(xs) / xs.length;
const models = {
  "Weekly seasonal": (xs, i) =>
    average([1, 2, 3, 4].map((w) => xs.at((i % 7) - 7 * w))),
  "Rolling mean": (xs) => average(xs.slice(-14)),
  "Exponential smoothing": (xs) =>
    xs.reduce((level, v) => 0.32 * v + 0.68 * level),
};
export function plan(history, stock, incoming, lead) {
  if (history.length < 42 || history.some((v) => !Number.isFinite(v) || v < 0))
    throw Error("Invalid history");
  // Walk forward one day at a time without exposing future observations.
  const scores = Object.entries(models)
    .map(([model, predict]) => {
      const errors = history
        .slice(-14)
        .map((v, i) => Math.abs(v - predict(history.slice(0, i - 14), 0)));
      return { model, mae: average(errors) };
    })
    .sort((a, b) => a.mae - b.mae);
  const { model, mae } = scores[0];
  const forecast = Array.from(
    { length: 28 },
    (_, i) => +models[model](history, i).toFixed(1),
  );
  const daily = average(forecast);
  const buffer = Math.ceil(mae * Math.sqrt(lead) * 1.5);
  const reorder = Math.ceil(sum(forecast.slice(0, lead)) + buffer);
  const target = Math.ceil(sum(forecast.slice(0, lead + 14)) + buffer);
  const position = stock + incoming;
  const status =
    position <= reorder && target > position
      ? "Reorder"
      : incoming
        ? "Inbound"
        : "Healthy";
  return {
    model,
    mae,
    forecast,
    buffer,
    reorder,
    target,
    status,
    quantity: status === "Reorder" ? target - position : 0,
    cover: daily ? Math.floor(stock / daily) : null,
    scores,
  };
}
