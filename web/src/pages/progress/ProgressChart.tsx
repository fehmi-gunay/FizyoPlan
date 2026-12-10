import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { ProgressPoint, ProgressThresholds } from '../../api/progress.ts';
import { tr } from '../../strings/tr.ts';
import {
  AXIS_TICKS,
  baseLabelStep,
  fittingLabelStep,
  labelIndices,
  parseDay,
  spreadLabels,
  xPercent,
  yPercent,
} from './chartLayout.ts';
import styles from './ProgressChart.module.css';

const t = tr.progress;

// Width of one written day label, in rem ("22 Mar" at caption size plus air)
const LABEL_WIDTH_REM = 4;
// Smallest vertical distance of two labels at the right end, in percent of the plot height
const MIN_LABEL_GAP = 11;

function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => true,
  );
}

// Width of the plot in px and the px size of 1 rem, kept up to date while the window or the text size changes
function usePlotMetrics() {
  const ref = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ width: 0, rem: 16 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setMetrics({ width: element.clientWidth, rem });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, ...metrics };
}

interface ProgressChartProps {
  series: ProgressPoint[];
  thresholds: ProgressThresholds | null;
  // The spoken summary of the whole chart
  summary: string;
}

// The line chart of PR-1 (tasarim-dili.md § 7.33): plain SVG, positions in percent, no chart library. The axis texts
// and series names are HTML around the SVG (aria-hidden); the table view carries the same data in words.
export function ProgressChart({ series, thresholds, summary }: ProgressChartProps) {
  const isWide = useMediaQuery('(min-width: 56em)');
  const isMedium = useMediaQuery('(min-width: 44em)');
  const { ref, width, rem } = usePlotMetrics();

  const count = series.length;
  const step = fittingLabelStep(baseLabelStep(isWide, isMedium), count, width, LABEL_WIDTH_REM * rem);
  const labelled = labelIndices(count, step);

  const last = series[count - 1];
  const [painNameY, difficultyNameY] = spreadLabels([yPercent(last.pain), yPercent(last.difficulty)], MIN_LABEL_GAP);

  const thresholdLabelY = thresholds
    ? spreadLabels([yPercent(thresholds.pain), yPercent(thresholds.difficulty)], MIN_LABEL_GAP)
    : null;

  return (
    <div className={styles.chart}>
      <div className={styles.plot} ref={ref}>
        <svg className={styles.svg} role="img" aria-label={summary}>
          {AXIS_TICKS.map((tick) => (
            <line key={tick} className={styles.grid} x1="0%" x2="100%" y1={`${yPercent(tick)}%`} y2={`${yPercent(tick)}%`} />
          ))}
          {thresholds ? (
            <>
              <line
                className={`${styles.threshold} ${styles.painColor}`}
                x1="0%"
                x2="100%"
                y1={`${yPercent(thresholds.pain)}%`}
                y2={`${yPercent(thresholds.pain)}%`}
              />
              <line
                className={`${styles.threshold} ${styles.difficultyColor}`}
                x1="0%"
                x2="100%"
                y1={`${yPercent(thresholds.difficulty)}%`}
                y2={`${yPercent(thresholds.difficulty)}%`}
              />
            </>
          ) : null}
          {(['pain', 'difficulty'] as const).map((key) =>
            series.slice(1).map((point, i) => (
              <line
                key={`${key}-${point.date}`}
                className={`${styles.line} ${key === 'pain' ? styles.painColor : styles.difficultyColor}`}
                x1={`${xPercent(i, count)}%`}
                y1={`${yPercent(series[i][key])}%`}
                x2={`${xPercent(i + 1, count)}%`}
                y2={`${yPercent(point[key])}%`}
              />
            )),
          )}
          {series.map((point, i) => (
            <rect
              key={`d-${point.date}`}
              className={`${styles.squareMarker} ${styles.difficultyFill}`}
              x={`${xPercent(i, count)}%`}
              y={`${yPercent(point.difficulty)}%`}
              width="8"
              height="8"
            />
          ))}
          {series.map((point, i) => (
            <circle
              key={`p-${point.date}`}
              className={styles.painFill}
              cx={`${xPercent(i, count)}%`}
              cy={`${yPercent(point.pain)}%`}
              r="4"
            />
          ))}
        </svg>

        <div aria-hidden="true">
          {AXIS_TICKS.map((tick) => (
            <span key={tick} className={styles.yLabel} style={{ top: `${yPercent(tick)}%` }}>
              {tick}
            </span>
          ))}
          {labelled.map((i) => {
            const { month, day } = parseDay(series[i].date);
            return (
              <span key={series[i].date} className={styles.xLabel} style={{ left: `${xPercent(i, count)}%` }}>
                {t.shortDate(month, day)}
              </span>
            );
          })}
          <span className={`${styles.seriesName} ${styles.painColorText}`} style={{ top: `${painNameY}%` }}>
            {t.legend.pain}
          </span>
          <span className={`${styles.seriesName} ${styles.difficultyColorText}`} style={{ top: `${difficultyNameY}%` }}>
            {t.legend.difficulty}
          </span>
          {thresholds && thresholdLabelY ? (
            <>
              <span
                className={`${styles.thresholdLabel} ${styles.painColorText}`}
                style={{ top: `${thresholdLabelY[0]}%` }}
              >
                {t.painThreshold(thresholds.pain)}
              </span>
              <span
                className={`${styles.thresholdLabel} ${styles.difficultyColorText}`}
                style={{ top: `${thresholdLabelY[1]}%` }}
              >
                {t.difficultyThreshold(thresholds.difficulty)}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
