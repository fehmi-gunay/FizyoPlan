import { useRef, useState, useSyncExternalStore } from 'react';
import { Button } from '../../components/Button.tsx';
import { Icon } from '../../components/Icon.tsx';
import { tr } from '../../strings/tr.ts';
import { isVideoPath } from '../panel-exercises/exerciseSchema.ts';
import styles from './VideoPlayer.module.css';
import { formatClock } from './useSetTimer.ts';

const t = tr.exerciseDay.video;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION).matches;
}

// Only files of our own server (/videolar/…, KAPSAM § 6) are played; anything else is treated like a video that did
// not load
function isSecureUrl(url: string | null): url is string {
  return url !== null && isVideoPath(url);
}

interface VideoPlayerProps {
  url: string | null;
  // The exercise name: "Köprü kurma videosu" is the accessible name of the video
  name: string;
}

// Video frame (tasarim-dili.md § 7.22, ekranlar.md § 10): 16:9, loops, silent. It starts by itself unless the user
// asked for reduced motion; "Durdur" / "Oynat" is always the first control (WCAG 2.2.2). A video that cannot load
// shows EX-1f; the steps below stay usable.
export function VideoPlayer({ url, name }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduced = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
  const [attempt, setAttempt] = useState(0);
  const [errored, setErrored] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState<number | null>(null);

  const failed = errored || !isSecureUrl(url);

  const retry = () => {
    setErrored(false);
    setPlaying(false);
    setCurrent(0);
    setDuration(null);
    setAttempt((value) => value + 1);
  };

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };

  if (failed) {
    return (
      <div className={`${styles.frame} ${styles.frameFailed}`}>
        <div className={styles.failed} role="group" aria-label={t.label(name)}>
          <Icon name="videocam_off" size={3} />
          <p className={styles.failedTitle}>{t.failed.title}</p>
          <p className={styles.failedText}>{t.failed.text}</p>
          {isSecureUrl(url) ? (
            <Button variant="outline" icon="refresh" onPress={retry}>
              {t.failed.retry}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.player}>
      <div className={styles.frame}>
        <video
          key={attempt}
          ref={videoRef}
          className={styles.video}
          src={url}
          aria-label={t.label(name)}
          muted
          loop
          playsInline
          preload="metadata"
          autoPlay={!reduced}
          onPlay={() => {
            setPlaying(true);
          }}
          onPause={() => {
            setPlaying(false);
          }}
          onLoadedMetadata={(event) => {
            setDuration(event.currentTarget.duration);
          }}
          onTimeUpdate={(event) => {
            const seconds = Math.floor(event.currentTarget.currentTime);
            setCurrent((previous) => (previous === seconds ? previous : seconds));
          }}
          onError={() => {
            setErrored(true);
          }}
        />
      </div>
      <div className={styles.controls}>
        <Button variant="outline" icon={playing ? 'pause' : 'play_arrow'} onPress={toggle}>
          {playing ? t.pause : t.play}
        </Button>
        {duration !== null && Number.isFinite(duration) ? (
          <span className={styles.time}>{t.time(formatClock(current), formatClock(duration))}</span>
        ) : null}
      </div>
    </div>
  );
}
