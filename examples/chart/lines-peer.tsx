import {
  ChartContainer,
  ChartGrid,
  ChartLabels,
  ChartLine,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
} from "@grasp-os/ui/components/chart";
import * as stylex from "@stylexjs/stylex";

const layout = stylex.create({
  wide: { width: "100%", maxWidth: 560 },
});

const days = ["Mon 1", "Tue 2", "Wed 3", "Thu 4", "Fri 5"];
const hours = ["00:00", "06:00", "12:00", "18:00"];

// How long Contoso's shop and its stock service took to answer, every six hours for five days, in
// milliseconds. The shop is the value; the stock service is its peer, dashed and violet, and each
// is named at its end. The axis names each day at its first hour.
const shop = [
  182, 214, 268, 231, 176, 209, 274, 236, 188, 221, 296, 247, 179, 205, 261,
  228, 184, 212, 255, 219,
];
const stock = [
  96, 118, 142, 127, 92, 121, 151, 133, 101, 126, 164, 139, 94, 115, 138, 122,
  98, 119, 135, 117,
];
const data = days.flatMap((day, dayIndex) =>
  hours.map((hour, hourIndex) => ({
    at: `${day} ${hour}`,
    shop: shop[dayIndex * hours.length + hourIndex] ?? 0,
    stock: stock[dayIndex * hours.length + hourIndex] ?? 0,
  }))
);
const ticks = days.map((day) => `${day} ${hours[0]}`);

export default function ChartLinesPeer() {
  return (
    <ChartContainer
      aria-label="Time to answer, shop and stock service, by six hours"
      summary="The shop answered in 180 to 300 ms, slowest each midday; the stock service in about half that."
      data={data}
      xKey="at"
      config={{ shop: { label: "Shop" }, stock: { label: "Stock" } }}
      style={layout.wide}
    >
      <ChartGrid />
      <ChartXAxis
        ticks={ticks}
        valueFormatter={(at) => String(at).slice(0, -6)}
      />
      <ChartYAxis />
      <ChartLine dataKey="shop" />
      <ChartLine dataKey="stock" variant="peer" />
      <ChartLabels />
      <ChartTooltip
        sortOrder="descending"
        valueFormatter={(value) => `${value} ms`}
      />
    </ChartContainer>
  );
}
