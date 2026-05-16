import {
  useGetMonthlyCandleData,
  GetMonthlyCandleDataParams,
} from "@workspace/api-client-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Customized,
} from "recharts";

const MONTH_NAMES = [
  "Jan","Feb","Mar","Apr","May","Jun",
  "Jul","Aug","Sep","Oct","Nov","Dec",
];

function formatMonth(yyyyMM: string) {
  const [, m] = yyyyMM.split("-");
  return MONTH_NAMES[parseInt(m, 10) - 1] ?? yyyyMM;
}

function formatCurrency(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

const BEAR_COLOR = "#dc2626"; // red  — spending accelerating (close > open)
const BULL_COLOR = "#16a34a"; // green — spending slowing (close < open)
const WICK_W = 1.5;

interface CandlePayload {
  month: string;
  open: number;
  close: number;
  high: number;
  low: number;
  total: number;
  count: number;
  bullish: boolean;
}

// ------------------------------------------------------------------
// Custom tooltip
// ------------------------------------------------------------------
interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: CandlePayload }>;
}

function CandleTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  const color = d.bullish ? BEAR_COLOR : BULL_COLOR;

  return (
    <div className="bg-white border border-border rounded-lg shadow-lg p-3 text-xs min-w-[164px]">
      <div className="font-semibold text-foreground mb-2 text-sm">
        {formatMonth(d.month)}
      </div>
      <div className="space-y-1">
        <Row label="Monthly total"      val={formatCurrency(d.total)} bold />
        <Row label="Day high"           val={formatCurrency(d.high)} color={BEAR_COLOR} />
        <Row label="Day low"            val={formatCurrency(d.low)}  color={BULL_COLOR} />
        <div className="border-t border-border my-1" />
        <Row label="1st-half daily avg" val={formatCurrency(d.open)} />
        <Row label="2nd-half daily avg" val={formatCurrency(d.close)} />
        <div className="flex items-center justify-between gap-4 pt-0.5">
          <span className="text-muted-foreground">Trend</span>
          <span className="font-semibold" style={{ color }}>
            {d.bullish ? "↑ Accelerating" : "↓ Slowing"}
          </span>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  val,
  bold,
  color,
}: {
  label: string;
  val: string;
  bold?: boolean;
  color?: string;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={bold ? "font-semibold text-foreground" : "font-medium text-foreground"}
        style={color ? { color } : undefined}
      >
        {val}
      </span>
    </div>
  );
}

// ------------------------------------------------------------------
// Custom SVG candlestick layer rendered via <Customized>
// ------------------------------------------------------------------
interface AxisScale {
  bandwidth?: () => number;
  (value: string | number): number;
}

interface CandleLayerProps {
  xAxisMap?: Record<string, { scale: AxisScale }>;
  yAxisMap?: Record<string, { scale: AxisScale }>;
  data: CandlePayload[];
}

function CandlestickLayer({ xAxisMap, yAxisMap, data }: CandleLayerProps) {
  if (!xAxisMap || !yAxisMap || !data.length) return null;

  const xAxis = Object.values(xAxisMap)[0];
  const yAxis = Object.values(yAxisMap)[0];
  if (!xAxis || !yAxis) return null;

  const bandwidth = xAxis.scale.bandwidth?.() ?? 30;
  const bodyW = Math.max(bandwidth * 0.55, 4);

  return (
    <g>
      {data.map((d) => {
        const cx = xAxis.scale(formatMonth(d.month)) + bandwidth / 2;
        const color = d.bullish ? BEAR_COLOR : BULL_COLOR;

        const pyHigh = yAxis.scale(d.high);
        const pyLow  = yAxis.scale(d.low);
        const pyTop  = yAxis.scale(Math.max(d.open, d.close));
        const pyBot  = yAxis.scale(Math.min(d.open, d.close));
        const bodyH  = Math.max(pyBot - pyTop, 1);

        return (
          <g key={d.month}>
            {/* upper wick */}
            <line
              x1={cx} y1={pyHigh} x2={cx} y2={pyTop}
              stroke={color} strokeWidth={WICK_W}
            />
            {/* body */}
            <rect
              x={cx - bodyW / 2} y={pyTop}
              width={bodyW} height={bodyH}
              fill={color} opacity={0.85} rx={2}
            />
            {/* lower wick */}
            <line
              x1={cx} y1={pyBot} x2={cx} y2={pyLow}
              stroke={color} strokeWidth={WICK_W}
            />
          </g>
        );
      })}
    </g>
  );
}

// ------------------------------------------------------------------
// Public component
// ------------------------------------------------------------------
interface Props {
  months?: number;
}

export function CandlestickChart({ months = 12 }: Props) {
  const params: GetMonthlyCandleDataParams = { months };
  const { data, isLoading } = useGetMonthlyCandleData(params);

  const candles = data ?? [];

  const allValues = candles.flatMap((d) => [d.low, d.high, d.open, d.close]);
  const yMin = allValues.length
    ? Math.max(0, Math.min(...allValues) * 0.85)
    : 0;
  const yMax = allValues.length ? Math.max(...allValues) * 1.1 : 100;

  // recharts needs at least one dataKey to render axes correctly;
  // we pass the monthly label as x-axis key and use Customized for drawing.
  const chartData = candles.map((d) => ({ month: formatMonth(d.month) }));

  return (
    <Card className="border-card-border">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-base font-semibold">
              Monthly spending candlestick
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Body = 1st vs 2nd-half daily avg &nbsp;·&nbsp; Wicks = day min / max
            </CardDescription>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm"
                style={{ background: BEAR_COLOR }}
              />
              Accelerating
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block w-2.5 h-2.5 rounded-sm"
                style={{ background: BULL_COLOR }}
              />
              Slowing
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : candles.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <p className="text-sm font-medium">No data yet</p>
            <p className="text-xs">
              Add expenses across multiple days to see candle patterns
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(150 15% 88%)"
                vertical={false}
              />
              <XAxis
                dataKey="month"
                type="category"
                tick={{ fontSize: 12, fill: "#7a9a8a" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[yMin, yMax]}
                tick={{ fontSize: 12, fill: "#7a9a8a" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${v}`}
              />
              <Tooltip
                content={
                  <CandleTooltip />
                }
                cursor={{ stroke: "hsl(150 15% 88%)", strokeWidth: 1 }}
              />
              <Customized
                component={(props: Record<string, unknown>) =>
                  CandlestickLayer({
                    xAxisMap: props.xAxisMap as CandleLayerProps["xAxisMap"],
                    yAxisMap: props.yAxisMap as CandleLayerProps["yAxisMap"],
                    data: candles,
                  })
                }
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
