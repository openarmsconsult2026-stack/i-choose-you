import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import Colors from '@/constants/Colors';
import type { PricePoint } from '@/hooks/usePriceHistory';

interface Props {
  data: PricePoint[];
  height?: number;
  onPeriodChange?: (days: number) => void;
  activePeriod?: number;
}

const PERIODS = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
];

const CHART_PADDING_LEFT = 60;
const CHART_PADDING_RIGHT = 16;
const CHART_PADDING_TOP = 12;
const CHART_PADDING_BOTTOM = 28;
const DOT_SIZE = 6;

function formatPrice(val: number): string {
  if (val >= 1000) return `$${(val / 1000).toFixed(1)}k`;
  if (val >= 100) return `$${val.toFixed(0)}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(3)}`;
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  const month = d.toLocaleString('en-US', { month: 'short' });
  return `${month} ${d.getDate()}`;
}

/**
 * Calculate distance and angle between two points for drawing a connecting line.
 */
function getLineProps(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { width: number; angle: number; left: number; top: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const width = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  return { width, angle, left: x1, top: y1 };
}

export default function PriceHistoryChart({
  data,
  height = 200,
  onPeriodChange,
  activePeriod = 30,
}: Props) {
  const colorScheme = useColorScheme() ?? 'light';
  const theme = Colors[colorScheme];
  const [selectedPeriod, setSelectedPeriod] = useState(activePeriod);

  // Filter to only points with a valid market price
  const validPoints = useMemo(
    () => data.filter((p) => p.market !== null && p.market !== undefined),
    [data]
  );

  const chartWidth = 320; // Will be overridden by onLayout
  const [containerWidth, setContainerWidth] = useState(chartWidth);

  const plotWidth = containerWidth - CHART_PADDING_LEFT - CHART_PADDING_RIGHT;
  const plotHeight = height - CHART_PADDING_TOP - CHART_PADDING_BOTTOM;

  const { minPrice, maxPrice, points } = useMemo(() => {
    if (validPoints.length === 0) {
      return { minPrice: 0, maxPrice: 0, points: [] };
    }

    const prices = validPoints.map((p) => p.market as number);
    let min = Math.min(...prices);
    let max = Math.max(...prices);

    // Add 10% padding to y-axis range
    const range = max - min || 1;
    min = Math.max(0, min - range * 0.1);
    max = max + range * 0.1;

    const pts = validPoints.map((p, i) => {
      const x =
        CHART_PADDING_LEFT +
        (validPoints.length > 1
          ? (i / (validPoints.length - 1)) * plotWidth
          : plotWidth / 2);
      const y =
        CHART_PADDING_TOP +
        plotHeight -
        ((((p.market as number) - min) / (max - min)) * plotHeight);
      return { x, y, price: p.market as number, date: p.date };
    });

    return { minPrice: min, maxPrice: max, points: pts };
  }, [validPoints, plotWidth, plotHeight]);

  const handlePeriodPress = (days: number) => {
    setSelectedPeriod(days);
    onPeriodChange?.(days);
  };

  // Empty state
  if (validPoints.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.card }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>
            Price History
          </Text>
          <View style={styles.periodRow}>
            {PERIODS.map((p) => (
              <TouchableOpacity
                key={p.days}
                style={[
                  styles.periodBtn,
                  {
                    backgroundColor:
                      selectedPeriod === p.days
                        ? Colors.primary
                        : theme.background,
                    borderColor: theme.border,
                  },
                ]}
                onPress={() => handlePeriodPress(p.days)}
              >
                <Text
                  style={[
                    styles.periodText,
                    {
                      color:
                        selectedPeriod === p.days ? '#FFFFFF' : theme.textSecondary,
                    },
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <View style={[styles.emptyChart, { height }]}>
          <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
            No price history yet
          </Text>
          <Text
            style={[styles.emptySubtext, { color: theme.textSecondary }]}
          >
            Price data will appear once tracking begins
          </Text>
        </View>
      </View>
    );
  }

  // Date labels: first, middle, last
  const dateLabels: { label: string; x: number }[] = [];
  if (points.length >= 1) {
    dateLabels.push({
      label: formatDateLabel(points[0].date),
      x: points[0].x,
    });
  }
  if (points.length >= 3) {
    const midIdx = Math.floor(points.length / 2);
    dateLabels.push({
      label: formatDateLabel(points[midIdx].date),
      x: points[midIdx].x,
    });
  }
  if (points.length >= 2) {
    dateLabels.push({
      label: formatDateLabel(points[points.length - 1].date),
      x: points[points.length - 1].x,
    });
  }

  // Mid price label
  const midPrice = (minPrice + maxPrice) / 2;

  return (
    <View style={[styles.container, { backgroundColor: theme.card }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>
          Price History
        </Text>
        <View style={styles.periodRow}>
          {PERIODS.map((p) => (
            <TouchableOpacity
              key={p.days}
              style={[
                styles.periodBtn,
                {
                  backgroundColor:
                    selectedPeriod === p.days
                      ? Colors.primary
                      : theme.background,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => handlePeriodPress(p.days)}
            >
              <Text
                style={[
                  styles.periodText,
                  {
                    color:
                      selectedPeriod === p.days ? '#FFFFFF' : theme.textSecondary,
                  },
                ]}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Chart area */}
      <View
        style={{ height, position: 'relative' }}
        onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
      >
        {/* Y-axis labels */}
        <Text
          style={[
            styles.yLabel,
            { top: CHART_PADDING_TOP - 6, color: theme.textSecondary },
          ]}
        >
          {formatPrice(maxPrice)}
        </Text>
        <Text
          style={[
            styles.yLabel,
            {
              top: CHART_PADDING_TOP + plotHeight / 2 - 6,
              color: theme.textSecondary,
            },
          ]}
        >
          {formatPrice(midPrice)}
        </Text>
        <Text
          style={[
            styles.yLabel,
            {
              top: CHART_PADDING_TOP + plotHeight - 6,
              color: theme.textSecondary,
            },
          ]}
        >
          {formatPrice(minPrice)}
        </Text>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((frac, idx) => (
          <View
            key={idx}
            style={[
              styles.gridLine,
              {
                top: CHART_PADDING_TOP + frac * plotHeight,
                left: CHART_PADDING_LEFT,
                width: plotWidth,
                borderBottomColor: theme.border,
              },
            ]}
          />
        ))}

        {/* Connecting lines between dots */}
        {points.map((pt, i) => {
          if (i === 0) return null;
          const prev = points[i - 1];
          const { width, angle, left, top } = getLineProps(
            prev.x,
            prev.y,
            pt.x,
            pt.y
          );
          return (
            <View
              key={`line-${i}`}
              style={{
                position: 'absolute',
                left,
                top: top - 1,
                width,
                height: 2,
                backgroundColor: theme.success,
                transformOrigin: '0 50%',
                transform: [{ rotate: `${angle}deg` }],
              }}
            />
          );
        })}

        {/* Data dots */}
        {points.map((pt, i) => (
          <View
            key={`dot-${i}`}
            style={[
              styles.dot,
              {
                left: pt.x - DOT_SIZE / 2,
                top: pt.y - DOT_SIZE / 2,
                backgroundColor: theme.success,
                borderColor: theme.card,
              },
            ]}
          />
        ))}

        {/* X-axis date labels */}
        {dateLabels.map((dl, i) => (
          <Text
            key={`date-${i}`}
            style={[
              styles.xLabel,
              {
                left: dl.x - 24,
                top: height - CHART_PADDING_BOTTOM + 8,
                color: theme.textSecondary,
              },
            ]}
          >
            {dl.label}
          </Text>
        ))}
      </View>

      {/* Current price summary */}
      {points.length > 0 && (
        <View style={styles.summary}>
          <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
            Latest
          </Text>
          <Text style={[styles.summaryPrice, { color: theme.success }]}>
            {formatPrice(points[points.length - 1].price)}
          </Text>
          {points.length >= 2 && (
            <Text
              style={[
                styles.summaryChange,
                {
                  color:
                    points[points.length - 1].price >= points[0].price
                      ? theme.success
                      : theme.danger,
                },
              ]}
            >
              {points[points.length - 1].price >= points[0].price ? '+' : ''}
              {(
                ((points[points.length - 1].price - points[0].price) /
                  (points[0].price || 1)) *
                100
              ).toFixed(1)}
              %
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  periodRow: {
    flexDirection: 'row',
    gap: 6,
  },
  periodBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '600',
  },
  yLabel: {
    position: 'absolute',
    left: 4,
    fontSize: 10,
    fontWeight: '500',
    width: 50,
    textAlign: 'right',
  },
  xLabel: {
    position: 'absolute',
    fontSize: 10,
    fontWeight: '500',
    width: 48,
    textAlign: 'center',
  },
  gridLine: {
    position: 'absolute',
    height: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 1.5,
  },
  emptyChart: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingTop: 8,
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryPrice: {
    fontSize: 18,
    fontWeight: '700',
  },
  summaryChange: {
    fontSize: 13,
    fontWeight: '600',
  },
});
