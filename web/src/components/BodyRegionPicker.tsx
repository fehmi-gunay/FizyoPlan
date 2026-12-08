import { CheckboxGroup, FieldError, Text } from 'react-aria-components';
import { useId, type Ref } from 'react';
import { Checkbox } from './Checkbox.tsx';
import { Icon } from './Icon.tsx';
import { useGroupFocus, type GroupHandle } from './useGroupFocus.ts';
import styles from './BodyRegionPicker.module.css';

export interface RegionOption {
  key: string;
  label: string;
}

interface BodyRegionPickerProps {
  // Legend of the list, e.g. "Ağrınız nerede?"
  legend: string;
  description?: string;
  // The four regions in list order: neck, shoulder, lower_back, knee
  options: readonly RegionOption[];
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
  ref?: Ref<GroupHandle>;
}

interface Shape {
  kind: 'rect' | 'circle';
  attrs: Record<string, number>;
  // Where the label goes when the region is chosen
  label: { x: number; y: number; inside?: boolean };
  // Paired region (both shoulders are one option, both knees too)
  pair?: { cx: number; cy: number; r: number };
}

// Region positions on the silhouette (viewBox 0 0 220 360)
const SHAPES: Record<string, Shape> = {
  neck: { kind: 'rect', attrs: { x: 99, y: 58, width: 22, height: 20, rx: 6 }, label: { x: 126, y: 72 } },
  shoulder: {
    kind: 'circle',
    attrs: { cx: 152, cy: 90, r: 13 },
    label: { x: 169, y: 96 },
    pair: { cx: 68, cy: 90, r: 13 },
  },
  lower_back: {
    kind: 'rect',
    attrs: { x: 76, y: 160, width: 68, height: 28, rx: 8 },
    label: { x: 110, y: 180, inside: true },
  },
  knee: {
    kind: 'circle',
    attrs: { cx: 128, cy: 276, r: 12 },
    label: { x: 144, y: 282 },
    pair: { cx: 92, cy: 276, r: 12 },
  },
};

// Body region picker: a plain front silhouette with four regions, and the same four options as a check box list.
// The list is the real control; the silhouette is a second way to tick it (aria-hidden) (tasarim-dili.md § 7.11).
export function BodyRegionPicker({ legend, description, options, value, onChange, error, ref }: BodyRegionPickerProps) {
  const root = useGroupFocus(ref);
  const legendId = useId();

  function toggle(region: string) {
    onChange(value.includes(region) ? value.filter((item) => item !== region) : [...value, region]);
  }

  function shapeOf(region: string, shape: Shape, on: boolean) {
    const className = on ? `${styles.region} ${styles.on}` : styles.region;
    return shape.kind === 'rect' ? (
      <rect className={className} {...shape.attrs} />
    ) : (
      <circle className={className} {...shape.attrs} data-region={region} />
    );
  }

  return (
    <div ref={root} className={styles.picker}>
      <svg viewBox="0 0 220 360" className={styles.silhouette} aria-hidden="true" focusable="false">
        <circle className={styles.shape} cx="110" cy="34" r="24" />
        <rect className={styles.shape} x="72" y="80" width="76" height="120" rx="18" />
        <rect className={styles.shape} x="44" y="86" width="22" height="104" rx="11" />
        <rect className={styles.shape} x="154" y="86" width="22" height="104" rx="11" />
        <rect className={styles.shape} x="78" y="196" width="28" height="150" rx="14" />
        <rect className={styles.shape} x="114" y="196" width="28" height="150" rx="14" />
        {options.map((option) => {
          const shape = SHAPES[option.key];
          if (!shape) return null;
          const on = value.includes(option.key);
          return (
            <g key={option.key} className={styles.hit} onClick={() => toggle(option.key)}>
              {shapeOf(option.key, shape, on)}
              {shape.pair ? (
                <circle className={on ? `${styles.region} ${styles.on}` : styles.region} {...shape.pair} />
              ) : null}
              {on ? (
                <text
                  x={shape.label.x}
                  y={shape.label.y}
                  textAnchor={shape.label.inside ? 'middle' : 'start'}
                  className={shape.label.inside ? styles.labelInside : styles.label}
                >
                  {option.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      <CheckboxGroup aria-labelledby={legendId} value={value} onChange={onChange} isInvalid={Boolean(error)} validationBehavior="aria" className={styles.list}>
        <fieldset className={styles.fieldset}>
          <legend id={legendId} className={styles.legend}>{legend}</legend>
          {description ? (
            <Text slot="description" className={styles.description}>
              {description}
            </Text>
          ) : null}
          {options.map((option) => (
            <Checkbox key={option.key} value={option.key}>
              {option.label}
            </Checkbox>
          ))}
          <FieldError className={styles.error}>
            <Icon name="error" size={1.25} />
            <span>{error}</span>
          </FieldError>
        </fieldset>
      </CheckboxGroup>
    </div>
  );
}
